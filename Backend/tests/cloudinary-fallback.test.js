/**
 * Cloudinary əlçatmaz olduqda MongoDB fallback testi.
 * Dummy açarlarla Cloudinary çağırışı uğursuz olur → şəkil yenə də daimi saxlanmalıdır.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Dummy açarlar (real deyil) — upload xəta verəcək, fallback işləməlidir
process.env.CLOUDINARY_CLOUD_NAME = 'demo';
process.env.CLOUDINARY_API_KEY = '123456789012345';
process.env.CLOUDINARY_API_SECRET = 'dummy-secret';

const fs = require('fs');
const mongoose = require('mongoose');
const ImageAsset = require('../models/ImageAsset');
const { processImage } = require('../middlewares/uploadMiddleware');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

let failed = 0;
const check = (name, cond, extra = '') => {
    if (cond) console.log(`✓ ${name}`);
    else { failed++; console.log(`✗ ${name} ${extra}`); }
};

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);

    const req = {
        file: undefined,
        files: [{ fieldname: 'images', originalname: 'fallback.png', mimetype: 'image/png', buffer: PNG }]
    };

    let nextError = null;
    await new Promise((resolve) => {
        processImage(req, {}, (err) => { nextError = err; resolve(); });
    });

    check('processImage xəta qaytarmadı', !nextError, nextError && nextError.message);
    const file = req.files[0];
    check('Cloudinary URL yoxdur (fallback)', !file.cloudinaryUrl, String(file.cloudinaryUrl));
    check('lokal fayl yolu təyin olundu', typeof file.path === 'string' && fs.existsSync(file.path), String(file.path));
    check('filename .webp ilə bitir', typeof file.filename === 'string' && file.filename.endsWith('.webp'));

    await mongoose.connect(process.env.MONGODB_URI);
    const asset = await ImageAsset.findOne({ filename: file.filename }).lean();    check('MongoDB-də daimi nüsxə var', Boolean(asset) && Number(asset.size) > 0, asset ? `size=${asset.size}` : 'yoxdur');

    // Təmizlik
    await ImageAsset.deleteMany({ filename: file.filename });
    await mongoose.connection.close();
    if (file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);

    console.log(failed === 0 ? '\n✅ Cloudinary fallback testləri keçdi' : `\n❌ ${failed} test uğursuz`);
    process.exitCode = failed === 0 ? 0 : 1;
})().catch((e) => { console.error('Xəta:', e.message); process.exitCode = 1; });
