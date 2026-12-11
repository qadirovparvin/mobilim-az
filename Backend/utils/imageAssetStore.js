const path = require('path');
const fs = require('fs');
const logger = require('./logger');

// Mongoose modeli yalnız ilk istifadədə yüklənir (startup-da model sırası problemi olmasın)
const getModel = () => require('../models/ImageAsset');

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
    if (!Buffer.isBuffer(data) || data.length === 0) throw new Error('Şəkil məlumatı boşdur');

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
    return ImageAsset.findOne({ filename: cleanName }).lean();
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
    checkImageAvailability
};
