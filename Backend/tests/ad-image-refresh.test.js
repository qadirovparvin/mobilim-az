/**
 * Elan redaktəsində itmiş şəkillərin avtomatik atılması testi.
 * Ssenari: elanda mövcud olmayan (restartda silinmiş) şəkil URL-i var;
 * istifadəçi yeni şəkil yükləyir → köhnə itmiş URL atılır, yeni şəkil qalır.
 * Backend işləməlidir: node Backend/ensure_backend.js (port 5000)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Ad = require('../models/Ad');
const ImageAsset = require('../models/ImageAsset');
const { generateAccessToken } = require('../utils/authSecurity');

const API = 'http://localhost:5000';
const ORIGIN = 'http://localhost:3000';
const EMAIL = 'ad_image_refresh_test@example.com';
const MISSING_URL = '/uploads/definitely-missing-image-0001.webp';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOneAndUpdate(
        { email: EMAIL },
        { name: 'Ad Image Refresh Test', role: 'user', status: 'active', isVerified: true, password: 'TestPass123!' },
        { upsert: true, new: true, returnDocument: 'after' }
    );
    const ad = await Ad.create({
        author: user._id,
        category: 'phone',
        brand: 'Apple',
        modelName: 'Image Refresh Test',
        price: 100,
        city: 'Bakı',
        images: [MISSING_URL],
        status: 'pending'
    });
    const token = generateAccessToken(user);
    await mongoose.connection.close();

    let failed = 0;
    const check = (name, cond, extra = '') => {
        if (cond) console.log(`✓ ${name}`);
        else { failed++; console.log(`✗ ${name} ${extra}`); }
    };

    const form = new FormData();
    form.append('images', JSON.stringify([MISSING_URL]));
    form.append('images', new Blob([PNG], { type: 'image/png' }), 'new.png');
    const res = await fetch(`${API}/api/ads/${ad._id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Origin': ORIGIN },
        body: form
    });
    const json = await res.json().catch(() => ({}));
    check('redaktə 200', res.status === 200, `status=${res.status} ${JSON.stringify(json).slice(0, 200)}`);

    await mongoose.connect(process.env.MONGODB_URI);
    const fresh = await Ad.findById(ad._id).lean();
    check('itmiş URL atıldı', !(fresh.images || []).includes(MISSING_URL), JSON.stringify(fresh.images));
    check('yeni şəkil əlavə olundu', (fresh.images || []).length === 1 && fresh.images[0] !== MISSING_URL,
        JSON.stringify(fresh.images));

    // Təmizlik
    const newUrl = (fresh.images || [])[0];
    if (newUrl) {
        const name = path.basename(newUrl);
        await ImageAsset.deleteMany({ filename: name });
        const disk = path.join(__dirname, '..', 'uploads', name);
        if (fs.existsSync(disk)) fs.unlinkSync(disk);
    }
    await Ad.deleteOne({ _id: ad._id });
    await User.deleteOne({ email: EMAIL });
    await mongoose.connection.close();

    console.log(failed === 0 ? '\n✅ Elan şəkil yeniləmə testləri keçdi' : `\n❌ ${failed} test uğursuz`);
    process.exitCode = failed === 0 ? 0 : 1;
})().catch((e) => { console.error('Xəta:', e.message); process.exitCode = 1; });
