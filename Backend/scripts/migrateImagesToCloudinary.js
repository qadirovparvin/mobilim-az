/**
 * Şəkil miqrasiyası: lokal /uploads/ yolları → Cloudinary.
 *
 * İstifadə:
 *   node scripts/migrateImagesToCloudinary.js
 *   (CLOUDINARY_* env açarları tələb olunur)
 *
 * - DB-də images sahəsi '/uploads/' ilə başlayan bütün elanları tapır.
 * - Lokal fayl HƏLƏ mövcuddursa → Cloudinary-yə yükləyir və DB URL-ini yeniləyir.
 * - Fayl itibsə (Render restart) → /tmp/missing_images.json-a yazır (manual re-upload üçün).
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const Ad = require('../models/Ad');

const CLOUDINARY_CONFIGURED = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI təyin edilməyib');
    process.exit(1);
}
if (!CLOUDINARY_CONFIGURED) {
    console.error('CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET tələb olunur');
    process.exit(1);
}

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

const UPLOADS_DIR = path.join(__dirname, '../uploads');
const localUploadsDir = path.resolve(process.env.UPLOADS_DIR || UPLOADS_DIR);
const localRootResolved = path.resolve(UPLOADS_DIR);
const tmpRootResolved = path.resolve(os.tmpdir(), 'uploads');

const uploadBuffer = (buffer, publicId, format) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
        { public_id: publicId, folder: 'mobilim/ads-migrated', resource_type: 'image', overwrite: false },
        (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
});

const resolveLocalFile = (urlPath) => {
    const base = path.basename(urlPath);
    for (const root of [localRootResolved, tmpRootResolved]) {
        const candidate = path.join(root, base);
        if (fs.existsSync(candidate)) return candidate;
    }
    return null;
};

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('DB bağlı:', mongoose.connection.host, '/', mongoose.connection.name);

    const ads = await Ad.find({ images: { $elemMatch: { $regex: '^/uploads/' } } })
        .select('_id images')
        .lean();

    console.log(`Miqrasiya üçün ${ads.length} elan tapıldı`);

    const missing = [];
    let migratedFiles = 0;
    let migratedAds = 0;

    for (const ad of ads) {
        let changed = false;
        const newImages = [];

        for (const img of ad.images || []) {
            if (!/^\/uploads\//.test(img || '')) { newImages.push(img); continue; }
            const localFile = resolveLocalFile(img);
            if (!localFile) {
                missing.push({ adId: String(ad._id), url: img });
                newImages.push(img); // yolu saxla — manual re-upload sonrası yenilənəcək
                continue;
            }
            try {
                const buffer = fs.readFileSync(localFile);
                const publicId = path.basename(img).replace(/\.[^.]+$/, '');
                const format = /\.jpe?g$/i.test(img) ? 'jpg' : (/\.png$/i.test(img) ? 'png' : 'webp');
                const result = await uploadBuffer(buffer, `migrated-${publicId}`, format);
                newImages.push(result.secure_url);
                migratedFiles += 1;
                changed = true;
                console.log(`  ✓ ${img} → ${result.secure_url}`);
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

    const missingPath = path.join(os.tmpdir(), 'missing_images.json');
    fs.writeFileSync(missingPath, JSON.stringify(missing, null, 2));

    console.log('──────────────────────────────');
    console.log(`Elanlar: ${ads.length} | yenilənən: ${migratedAds} | köçürülən fayl: ${migratedFiles}`);
    console.log(`İtkin (lokalda yox): ${missing.length} → ${missingPath}`);
    console.log('Qeyd: itkin şəkilləri orijinal mənbədən (telefon/backup) yenidən yükləmək lazımdır.');

    await mongoose.disconnect();
    process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
