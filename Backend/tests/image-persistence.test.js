/**
 * Şəkil saxlama davamlılığı testi.
 * Yoxlayır: upload → disk + MongoDB; disk faylı silinsə də `/uploads/...` DB-dən qayıdır.
 * Backend işləməlidir: node Backend/ensure_backend.js (port 5000)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const ImageAsset = require('../models/ImageAsset');
const { generateAccessToken } = require('../utils/authSecurity');

const API = 'http://localhost:5000';
const ORIGIN = 'http://localhost:3000';
const EMAIL = 'image_persist_test@example.com';
// 1x1 PNG (magic bytes düzgündür → sharp qəbul edir)
const PNG_1PX = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
);

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);

    const user = await User.findOneAndUpdate(
        { email: EMAIL },
        { name: 'Image Persist Test', role: 'user', status: 'active', isVerified: true, password: 'TestPass123!' },
        { upsert: true, new: true, returnDocument: 'after' }
    );
    const token = generateAccessToken(user);
    await mongoose.connection.close();

    let failed = 0;
    const check = (name, cond, extra = '') => {
        if (cond) console.log(`✓ ${name}`);
        else { failed++; console.log(`✗ ${name} ${extra}`); }
    };

    // 1) Upload
    const form = new FormData();
    form.append('image', new Blob([PNG_1PX], { type: 'image/png' }), 'test.png');
    let res = await fetch(`${API}/api/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Origin': ORIGIN },
        body: form
    });
    const uploadJson = await res.json().catch(() => ({}));
    check('upload 200', res.status === 200, `status=${res.status} ${JSON.stringify(uploadJson).slice(0, 200)}`);
    const url = uploadJson.url || '';
    check('URL /uploads/ ilə başlayır', url.startsWith('/uploads/'), url);

    const filename = path.basename(url);
    const diskPath = path.join(__dirname, '..', 'uploads', filename);

    // 2) DB-də qeyd var
    await mongoose.connect(process.env.MONGODB_URI);
    const asset = await ImageAsset.findOne({ filename }).lean();
    check('MongoDB image_assets qeydi var', Boolean(asset) && Number(asset.size) > 0,
        asset ? `size=${asset.size}` : 'tapılmadı');
    await mongoose.connection.close();

    // 3) Diskdən oxunur
    res = await fetch(`${API}${url}`);
    check('diskdən 200 gəlir', res.status === 200, `status=${res.status}`);
    check('content-type image/*', /^image\//i.test(res.headers.get('content-type') || ''));

    // 4) Render restart simulyasiyası — disk faylını sil
    const diskExistsBefore = fs.existsSync(diskPath);
    if (diskExistsBefore) fs.unlinkSync(diskPath);
    check('disk faylı silindi (restart simulyasiyası)', !fs.existsSync(diskPath));

    res = await fetch(`${API}${url}`);
    const bodyBuf = Buffer.from(await res.arrayBuffer());
    check('disk silindikdən sonra DB-dən 200', res.status === 200, `status=${res.status}`);
    check('DB cavabı real şəkil baytlarıdır', bodyBuf.length > 50 && /^image\//i.test(res.headers.get('content-type') || ''),
        `bytes=${bodyBuf.length}`);

    // 5) Təmizlik
    await mongoose.connect(process.env.MONGODB_URI);
    await ImageAsset.deleteMany({ filename });
    await User.deleteOne({ email: EMAIL });
    await mongoose.connection.close();
    if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);

    console.log(failed === 0 ? '\n✅ Şəkil davamlılığı testləri keçdi' : `\n❌ ${failed} test uğursuz`);
    process.exitCode = failed === 0 ? 0 : 1;
})().catch((e) => { console.error('Xəta:', e.message); process.exitCode = 1; });
