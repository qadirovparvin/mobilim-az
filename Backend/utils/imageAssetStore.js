const path = require('path');
const fs = require('fs');
const logger = require('./logger');

// Mongoose modeli yalnız ilk istifadədə yüklənir (startup-da model sırası problemi olmasın)
const getModel = () => require('../models/ImageAsset');

// ── Şəkil məzmunu normalizasiyası (KORLANMIŞ base64 MƏTNİ düzəldilir) ─────────
// Tarixi bug: köhnə kod image_assets-a Buffer əvəzinə base64 STRING yazırdı
// (məzmun literal `"UklGR...` kimi başlayır). Belə fayl brauzerdə decode
// OLUNMUR → onError → "şəkil yoxdur" placeholder-i. Aşağıdakı funksiyalar:
//   • yazı zamanı string/dataURL-i binary-ə çevirir,
//   • oxuma zamanı korlanmış qeydi AVTOMATİK düzəldir (migration lazım deyil).
const isImageBuffer = (buf) => {
    if (!Buffer.isBuffer(buf) || buf.length < 12) return false;
    // WEBP: RIFF....WEBP | JPEG: FFD8FF | PNG: 89504E47 | GIF: GIF8
    if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
        buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return true;
    if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return true;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return true;
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
    return false;
};

// base64 MƏTNİNİ (kotecilmiş `"UklGR...` / dataURL daxil) binary-ə çevirir.
// Şəkil imzası yoxdursa null qaytarır (yalnış decode riskinə qarşı).
const decodeBase64ImageText = (raw) => {
    try {
        let text = Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw);
        text = text.trim().replace(/^["']+|["']+$/g, '').trim();
        const dataUrl = text.match(/^data:[^;]+;base64,(.+)$/s);
        if (dataUrl) text = dataUrl[1];
        if (!/^[A-Za-z0-9+/=\s]+$/.test(text)) return null;
        const decoded = Buffer.from(text.replace(/\s+/g, ''), 'base64');
        return isImageBuffer(decoded) ? decoded : null;
    } catch {
        return null;
    }
};

// DB-dən gələn data (Buffer | BSON Binary | string) → həmişə DÜZGÜN image Buffer
const normalizeImageData = (data) => {
    let buf = Buffer.isBuffer(data)
        ? data
        : (data && data.buffer ? Buffer.from(data.buffer) : Buffer.from(data));
    if (!isImageBuffer(buf)) {
        const decoded = decodeBase64ImageText(buf);
        if (decoded) return decoded;
    }
    return buf;
};

// `/uploads/xxx.webp`, `uploads/xxx.webp`, tam URL və ya yalnız fayl adı qəbul edilir
const normalizeFilename = (value) => {
    if (!value || typeof value !== 'string') return '';
    let raw = value.trim().replace(/\\/g, '/');
    if (!raw) return '';
    try {
        if (/^https?:\/\//i.test(raw)) raw = new URL(raw).pathname;
    } catch {
        return '';
    }
    const afterUploads = raw.match(/\/?uploads\/(.+)$/i);
    const candidate = afterUploads ? afterUploads[1] : raw;
    const base = path.basename(candidate);
    return base && base !== '.' && base !== '..' ? base : '';
};

// Şəkli MongoDB-yə yaz (eyni adla təkrar yazma — idempotent)
const saveImageAsset = async ({ filename, data, contentType = 'image/webp' }) => {
    const cleanName = normalizeFilename(filename);
    if (!cleanName) throw new Error('Şəkil adı düzgün deyil');

    // YAZI ZAMANI normalizasiya: string/dataURL göndərilsə belə binary yazılır
    const buf = normalizeImageData(data);
    if (!Buffer.isBuffer(buf) || buf.length === 0) throw new Error('Şəkil məlumatı boşdur');
    if (!isImageBuffer(buf)) throw new Error('Şəkil məzmunu tanınmadı (webp/jpeg/png/gif gözlənilirdi)');

    const ImageAsset = getModel();
    await ImageAsset.updateOne(
        { filename: cleanName },
        {
            $set: {
                filename: cleanName,
                contentType,
                size: data.length,
                data
            },
            $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true }
    );
    return cleanName;
};

const getImageAsset = async (filename) => {
    const cleanName = normalizeFilename(filename);
    if (!cleanName) return null;
    const ImageAsset = getModel();
    const asset = await ImageAsset.findOne({ filename: cleanName }).lean();
    if (!asset) return null;
    // OXUMA ZAMANI normalizasiya: köhnə base64-text qeydlər avtomatik binary-ə çevrilir
    asset.data = normalizeImageData(asset.data);
    asset.size = asset.data ? asset.data.length : 0;
    return asset;
};

// Silinən elan/avatar/loqo şəkillərinin DB nüsxələrini də təmizlə
const deleteImageAssets = async (filenames = []) => {
    const names = [...new Set((Array.isArray(filenames) ? filenames : [filenames])
        .map(normalizeFilename)
        .filter(Boolean))];
    if (names.length === 0) return { deletedCount: 0 };

    try {
        const ImageAsset = getModel();
        const result = await ImageAsset.deleteMany({ filename: { $in: names } });
        return { deletedCount: result.deletedCount || 0 };
    } catch (error) {
        logger.warn(`imageAssetStore: DB şəkilləri silinmədi — ${error.message}`);
        return { deletedCount: 0 };
    }
};

// Şəkil həqiqətən mövcuddur? (xarici URL-lər mövcud sayılır; /uploads üçün disk + DB yoxlanır)
const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

// FAİL-SAFE: DB sorğusu XƏTA verərsə 'unknown' qaytarılır — URL SİLİNMİR.
// (Əvvəl catch → false idi → boot vaxtı keçici DB xətası sağlam şəkillərin
//  silinməsinə səbəb ola bilərdi. Silinmə yalnız DB DƏQİQ "yoxdur" deyəndə olur.)
const checkImageAvailability = async (value) => {
    if (!value || typeof value !== 'string') return 'missing';
    const raw = value.trim();
    if (!raw) return 'missing';
    if (/^(https?:)?\/\//i.test(raw) || /^(data:image\/|blob:)/i.test(raw)) return 'external';
    // /uploads deyilsə (başqa yol) — xarici kimi qəbul olunur, toxunmuruq
    if (!/\/?uploads\//i.test(raw)) return 'external';

    const name = normalizeFilename(raw);
    if (!name) return 'missing';
    if (fs.existsSync(path.join(UPLOADS_ROOT, name))) return 'disk';

    try {
        const exists = await getModel().exists({ filename: name });
        return exists ? 'db' : 'missing';
    } catch (error) {
        logger.warn(`imageAssetStore: DB yoxlaması alınmadı (${name}) → unknown, URL saxlanılır: ${error.message}`);
        return 'unknown';
    }
};

const imageExists = async (value) => {
    const status = await checkImageAvailability(value);
    return status !== 'missing'; // unknown → saxlanılır (fail-safe)
};

module.exports = {
    normalizeFilename,
    saveImageAsset,
    getImageAsset,
    deleteImageAssets,
    imageExists,
    checkImageAvailability,
    isImageBuffer,
    normalizeImageData
};
