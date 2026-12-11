/**
 * PART C — DƏLİL TESTİ: "şəkil heç vaxt itməyəcək" (deploy-survival).
 *
 * Axın:
 *  1) Test istifadəçisi qeydiyyat (Bearer token)
 *  2) 2 şəkilli test elanı yarat (POST /api/ads, multipart)
 *  3) images URL-lərini yoxla (/uploads/images-*.webp)
 *  4) image_assets DB kolleksiyasında nüsxəni təsdiqlə
 *  5) DİSK FAYLLARINI SİL (Render deploy simulyasiyası)
 *  6) GET şəkil → yenə 200 (DB-dən qaytarılır) → ŞƏKİL İTMİR ✓
 *  7) Təmizlik: test elanını sil
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const mongoose = require('mongoose');

const BASE = 'http://localhost:5000';
const ORIGIN = 'http://localhost:5500';
const stamp = Date.now();

const j = (o) => JSON.stringify(o, null, 1);

async function main() {
    // 1) Qeydiyyat
    const reg = await fetch(BASE + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
        body: JSON.stringify({
            name: 'ImageTest', lastName: 'Survival',
            email: `img-survival-${stamp}@test.local`,
            password: 'Test!Passw0rd123'
        })
    });
    const regData = await reg.json().catch(() => ({}));
    if (!reg.ok) throw new Error('register: ' + reg.status + ' ' + JSON.stringify(regData).slice(0, 200));
    const token = regData.accessToken || regData.data?.accessToken || regData.token;
    console.log('1) register →', reg.status, '| token:', token ? 'OK' : 'YOX');

    // 2) 2 test şəkli hazırla (1200x800 PNG → server webp-ə çevirir)
    const mkPng = () => sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 40, g: 160, b: 90 } } }).png().toBuffer();
    const [buf1, buf2] = [await mkPng(), await mkPng()];

    const form = new FormData();
    form.append('category', 'Telefon');
    form.append('brand', 'Apple');
    form.append('modelName', 'iPhone 15 Pro Survival Test');
    form.append('price', '2500');
    form.append('condition', 'Yeni');
    form.append('description', 'Deploy-survival test elanı — avtomatik silinəcək.');
    form.append('city', 'Bakı');
    form.append('contactPhone', '+994701234567');
    form.append('images', new Blob([buf1], { type: 'image/png' }), 'shot1.png');
    form.append('images', new Blob([buf2], { type: 'image/png' }), 'shot2.png');

    const create = await fetch(BASE + '/api/ads', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, Origin: ORIGIN },
        body: form
    });
    const createData = await create.json().catch(() => ({}));
    if (!create.ok) throw new Error('create ad: ' + create.status + ' ' + JSON.stringify(createData).slice(0, 300));
    const ad = createData.ad || createData.data || createData;
    const adId = ad._id || ad.id;
    const images = ad.images || [];
    console.log('2) create ad →', create.status, '| id:', adId);
    console.log('   images:', j(images));

    const okUrls = images.every(u => /^\/uploads\/images-[a-f0-9-]+\.webp$/.test(u));
    console.log('   URL formatı (/uploads/images-*.webp):', okUrls ? '✓' : '✗ Gözlənilməz: ' + j(images));

    // 3) DB nüsxə təsdiqi
    await mongoose.connect(process.env.MONGODB_URI);
    const ImageAsset = mongoose.connection.collection('image_assets');
    const names = images.map(u => u.split('/').pop());
    const dbDocs = await ImageAsset.find({ filename: { $in: names } }).toArray();
    console.log('3) image_assets DB:', dbDocs.length + '/' + names.length, 'nüsxə', dbDocs.length === names.length ? '✓' : '✗');

    // 4) Disk fayllarını sil (deploy simulyasiyası)
    const uploadsDir = path.join(__dirname, '..', 'uploads');
    let deleted = 0;
    for (const name of names) {
        const p = path.join(uploadsDir, name);
        if (fs.existsSync(p)) { fs.unlinkSync(p); deleted++; }
    }
    console.log('4) disk faylları silindi (deploy simulyasiyası):', deleted + '/' + names.length);

    // 5) Yenidən GET → DB-dən qayıtmalıdır
    let stillOk = 0;
    for (const u of images) {
        const r = await fetch(BASE + u, { headers: { Origin: ORIGIN } });
        const ct = r.headers.get('content-type') || '';
        const bytes = r.ok ? (await r.arrayBuffer()).byteLength : 0;
        const good = r.status === 200 && ct.startsWith('image/webp') && bytes > 1000;
        if (good) stillOk++;
        console.log(`   GET ${u} → ${r.status} ${ct} ${bytes}B ${good ? '✓' : '✗'}`);
    }
    console.log('5) deploy-dan SONRA şəkillər yaşayan:', stillOk + '/' + images.length,
        stillOk === images.length ? '→ HEÇ VAXT İTMİR ✓' : '→ PROBLEM ✗');

    // 6) Təmizlik: test elanını sil (DB asset-ləri ilə birlikdə)
    const del = await fetch(BASE + '/api/ads/' + adId, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token, Origin: ORIGIN }
    });
    console.log('6) cleanup (elan silindi):', del.status);
    const left = await ImageAsset.countDocuments({ filename: { $in: names } });
    console.log('   DB asset qalığı:', left, left === 0 ? '✓' : '(manual təmizlənməli)');
    await mongoose.disconnect();

    if (okUrls && dbDocs.length === names.length && stillOk === images.length) {
        console.log('\n=== NƏTİCƏ: DƏLİL TAM — şəkillər deploy/silinmədən SONRA da yaşayır ✓ ===');
    } else {
        console.log('\n=== NƏTİCƏ: PROBLEM VAR — yuxarıdaki ✗ sətirlərə bax ===');
        process.exitCode = 1;
    }
}

main().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
