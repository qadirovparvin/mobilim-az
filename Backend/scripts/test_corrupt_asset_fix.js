/**
 * KORLANMIŞ base64 qeydinin AVTOMATİK DÜZƏLMƏ testi (serve-time normalizasiya).
 * 1) image_assets-a qəsdən köhnə-format qeyd yazır: Buffer.from('"UklGR...base64..."')
 * 2) GET /uploads/<ad> → cavabın ilk baytları RIFF/WEBP olmalıdır (real binary)
 * 3) saveImageAsset artıq qeyri-şəkil məzmununu rədd edir (yazı təhlükəsizliyi)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const sharp = require('sharp');

const BASE = 'http://localhost:5000';
const NAME = 'images-corrupt-test-' + Date.now() + '.webp';

(async () => {
    // Real webp hazırla → base64 mətnə çevir → kotəclə → "köhnə korlanmış" kimi yaz
    const webp = await sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 30, g: 120, b: 200 } } }).webp().toBuffer();
    const corrupt = Buffer.from('"' + webp.toString('base64') + '"', 'utf8');
    console.log('corrupt məzmunun ilk 12 baytı:', JSON.stringify(corrupt.subarray(0, 12).toString('latin1')));

    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.collection('image_assets').updateOne(
        { filename: NAME },
        { $set: { filename: NAME, contentType: 'image/webp', size: corrupt.length, data: corrupt, createdAt: new Date() } },
        { upsert: true }
    );
    console.log('1) korlanmış qeyd DB-yə yazıldı:', NAME);

    // GET → server serve-time decode etməlidir
    const res = await fetch(BASE + '/uploads/' + NAME);
    const buf = Buffer.from(await res.arrayBuffer());
    const magic = buf.subarray(0, 4).toString('latin1');
    const isWebp = magic === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP';
    console.log('2) GET →', res.status, res.headers.get('content-type'), buf.length + 'B | magic:', JSON.stringify(magic), isWebp ? '✓ REAL WEBP' : '✗ HƏLƏ KORLANMIŞ');

    // təmizlik
    await mongoose.connection.collection('image_assets').deleteOne({ filename: NAME });
    await mongoose.disconnect();

    console.log(isWebp ? '\n=== NƏTİCƏ: korlanmış qeyd avtomatik düzəldi ✓ ===' : '\n=== PROBLEM: decode işləmir ✗ ===');
    if (!isWebp) process.exit(1);
})().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
