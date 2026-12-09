/**
 * Şəkil miqrasiyası: lokal/DB-dəki `/uploads/...` şəkilləri → Cloudinary.
 *
 * İstifadə:
 *   node scripts/migrateImagesToCloudinary.js
 *   node scripts/migrateImagesToCloudinary.js --keep-db   (köçürüləndən sonra DB nüsxəsini saxla)
 *
 * Tələblər: CLOUDINARY_URL və ya CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET
 *
 * Mənbələr (sıra ilə):
 *   1) Render diski (Backend/uploads) — restart olmayıbsa fayl hələ də mövcuddur
 *   2) MongoDB `image_assets` kolleksiyası (2026-12 davamlılıq fixindən sonra yüklənən şəkillər)
 *   3) Heç biri yoxsa → itkin kimi hesabat verilir (orijinaldan yenidən yüklənməlidir)
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const Ad = require('../models/Ad');
const ImageAsset = require('../models/ImageAsset');
const {
    isCloudinaryConfigured,
    configureCloudinary,
    uploadBufferToCloudinary
} = require('../middlewares/cloudinaryUpload');

const KEEP_DB_COPY = process.argv.includes('--keep-db');

if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI təyin edilməyib');
    process.exit(1);
}
if (!isCloudinaryConfigured()) {
    console.error('Cloudinary açarları tələb olunur: CLOUDINARY_URL və ya CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET');
    process.exit(1);
}
configureCloudinary();

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const TMP_UPLOADS_DIR = path.resolve(os.tmpdir(), 'uploads');

const resolveLocalFile = (urlPath) => {
    const base = path.basename(urlPath);
    for (const root of [UPLOADS_DIR, TMP_UPLOADS_DIR]) {
        const candidate = path.join(root, base);
        if (fs.existsSync(candidate)) return candidate;
    }
    return null;
};

const readImageBuffer = async (urlPath) => {
    const localFile = resolveLocalFile(urlPath);
    if (localFile) {
        return { buffer: await fs.promises.readFile(localFile), source: 'disk' };
    }
    const name = path.basename(urlPath);
    const asset = await ImageAsset.findOne({ filename: name }).lean();
    if (asset && asset.data) {
        // Mongoose lean() BSON Binary qaytara bilər
        const buffer = Buffer.isBuffer(asset.data) ? asset.data : Buffer.from(asset.data.buffer || asset.data);
        return { buffer, source: 'mongodb' };
    }
    return null;
};

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('DB bağlı:', mongoose.connection.host, '/', mongoose.connection.name);

    const ads = await Ad.find({ images: { $elemMatch: { $regex: '/uploads/' } } })
        .select('_id images')
        .lean();

    console.log(`Miqrasiya üçün ${ads.length} elan tapıldı`);

    const missing = [];
    let migratedFiles = 0;
    let migratedFromDb = 0;
    let migratedAds = 0;

    for (const ad of ads) {
        let changed = false;
        const newImages = [];

        for (const img of ad.images || []) {
            if (typeof img !== 'string' || !/\/?uploads\//i.test(img)) {
                newImages.push(img);
                continue;
            }

            const source = await readImageBuffer(img);
            if (!source || !source.buffer || source.buffer.length === 0) {
                missing.push({ adId: String(ad._id), url: img });
                newImages.push(img);
                continue;
            }

            try {
                const publicId = path.basename(img).replace(/\.[^.]+$/, '');
                const result = await uploadBufferToCloudinary(source.buffer, `migrated-${publicId}`, { format: 'webp' });
                newImages.push(result.secure_url);
                migratedFiles += 1;
                if (source.source === 'mongodb') migratedFromDb += 1;

                if (source.source === 'mongodb' && !KEEP_DB_COPY) {
                    await ImageAsset.deleteOne({ filename: path.basename(img) });
                }
                changed = true;
                console.log(`  ✓ [${source.source}] ${img} → ${result.secure_url}`);
            } catch (err) {
                console.error(`  ✗ ${img}: ${err.message}`);
                missing.push({ adId: String(ad._id), url: img, error: err.message });
                newImages.push(img);
            }
        }

        if (changed) {
            await Ad.updateOne({ _id: ad._id }, { $set: { images: newImages } });
            migratedAds += 1;
        }
    }

    // Avatar/loqo kimi digər /uploads URL-ləri də varsa, itkin hesabatına düşməsi üçün
    // yalnız elan şəkilləri miqrasiya olunur (əhatəni genişləndirmək üçün ayrıca skript lazımdır).

    const missingPath = path.join(os.tmpdir(), 'missing_images.json');
    fs.writeFileSync(missingPath, JSON.stringify(missing, null, 2));

    console.log('──────────────────────────────');
    console.log(`Elanlar: ${ads.length} | yenilənən: ${migratedAds} | köçürülən fayl: ${migratedFiles} (DB-dən: ${migratedFromDb})`);
    console.log(`İtkin (nə diskdə, nə DB-də yox): ${missing.length} → ${missingPath}`);
    console.log('Qeyd: itkin şəkilləri orijinal mənbədən (telefon/backup) yenidən yükləmək lazımdır.');

    await mongoose.disconnect();
    process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
