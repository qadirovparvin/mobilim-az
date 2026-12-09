/**
 * Axtarış/filtr səhifəsinin API məntiqi testi (getAds):
 *  - brand=other  → standart kataloqda OLMAYAN brendlər
 *  - model=other  → kataloqda OLMAYAN model adları
 *  - city ə/e yazılışına dözümlülük (Abşeron vs Abşəron)
 *  - storage=1024+ → 1 TB / 2 TB elanlar
 *
 * İstifadə: node tests/filter-logic.test.js   (backend port 5000 işləməlidir)
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Ad = require('../models/Ad');
const User = require('../models/User');

const API = 'http://localhost:5000/api/ads';
let createdIds = [];

async function seedAds() {
    await mongoose.connect(process.env.MONGODB_URI);
    const email = 'filter_logic_test@example.com';
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name: 'Filter Tester', email, password: 'TestPass123!', role: 'user' });

    const base = { author: user._id, status: 'active', price: 500, condition: 'Yeni' };
    const ads = [
        // Qeyd: 'iTel' kataloqda OLMAYAN brenddir — "Digər markalar" filtri üçün test brendi
        // (əvvəl 'Meizu' idi, amma Meizu indi standart kataloqa əlavə olundu)
        { ...base, category: 'Telefon', brand: 'iTel', modelName: 'M6 Note', city: 'Bakı', specs: { memory: '64', ram: '4' } },
        { ...base, category: 'Telefon', brand: 'Apple', modelName: 'iPhone 15', city: 'Bakı', specs: { memory: '128', ram: '8' } },
        { ...base, category: 'Telefon', brand: 'Apple', modelName: 'iPad Pro', city: 'Abşəron', specs: { memory: '2048', ram: '16' } },
        { ...base, category: 'Telefon', brand: 'Samsung', modelName: 'Galaxy S23', city: 'Abşeron', specs: { memory: '256', ram: '8' } },
    ];
    for (const a of ads) {
        const doc = await Ad.create(a);
        createdIds.push(doc._id);
    }
    console.log(`🌱 ${createdIds.length} test elanı yaradıldı`);
}

async function cleanup() {
    if (createdIds.length) {
        await Ad.deleteMany({ _id: { $in: createdIds } });
        console.log('🧹 Test elanları silindi');
    }
    await mongoose.connection.close();
}

async function query(params) {
    const res = await fetch(`${API}?${new URLSearchParams(params)}`);
    if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return json.ads || [];
}

let failed = 0;
function check(name, cond, extra = '') {
    if (cond) console.log(`✓ ${name}`);
    else { failed++; console.log(`❌ ${name} ${extra}`); }
}

(async () => {
    try {
        await seedAds();

        // 1. brand=other → yalnız iTel (standart olmayan brend)
        let ads = await query({ brand: 'other', limit: 50 });
        const brands = ads.map(a => a.brand);
        check('brand=other → iTel daxildir', brands.includes('iTel'));
        check('brand=other → Apple/Samsung yoxdur', !brands.includes('Apple') && !brands.includes('Samsung'), JSON.stringify([...new Set(brands)]));

        // 2. model=other (markasız) → custom model "M6 Note", standart "iPhone 15" yox
        ads = await query({ model: 'other', limit: 50 });
        const models = ads.map(a => a.modelName);
        check('model=other → "M6 Note" daxildir', models.includes('M6 Note'));
        check('model=other → "iPhone 15" yoxdur', !models.includes('iPhone 15'), JSON.stringify(models));

        // 3. model=other + brand=Apple → "iPad Pro" (standart) yox, custom Apple modelləri
        ads = await query({ brand: 'Apple', model: 'other', limit: 50 });
        const appleModels = ads.map(a => a.modelName);
        check('Apple+model=other → "iPhone 15" və "iPad Pro" yoxdur (standart)', !appleModels.includes('iPhone 15') && !appleModels.includes('iPad Pro'), JSON.stringify(appleModels));

        // 4. brand=Apple → həm iPhone 15, həm iPad Pro
        ads = await query({ brand: 'Apple', limit: 50 });
        const appleAll = ads.map(a => a.modelName);
        check('brand=Apple → iPhone 15 + iPad Pro', appleAll.includes('iPhone 15') && appleAll.includes('iPad Pro'), JSON.stringify(appleAll));

        // 5. Şəhər: "Abşeron" sorğusu "Abşəron" (köhnə yazılış) elanı da tapmalıdır
        ads = await query({ city: 'Abşeron', limit: 50 });
        const cities = ads.map(a => a.city);
        check('city=Abşeron → "Abşəron" (köhnə yazılış) da tapılır', cities.includes('Abşəron'), JSON.stringify(cities));
        ads = await query({ city: 'Abşəron', limit: 50 });
        check('city=Abşəron → "Abşeron" da tapılır (iki tərəfli)', ads.some(a => a.city === 'Abşeron'));

        // 6. storage=1024+ → 2 TB (2048) elan
        ads = await query({ storage: '1024+', limit: 50 });
        check('storage=1024+ → 2048 GB elan tapılır', ads.some(a => a.specs?.memory === '2048' || a.yaddas === '2048'));

        // 7. storage=128 → yalnız 128 GB
        ads = await query({ storage: '128', limit: 50 });
        check('storage=128 → iPhone 15 (128 GB)', ads.some(a => a.modelName === 'iPhone 15'));
        check('storage=128 → 2048 GB elan YOXdur', !ads.some(a => (a.specs?.memory || a.yaddas) === '2048'));

        // 8. brand=iPhone model axtarışı
        ads = await query({ brand: 'Apple', model: 'iPhone 15', limit: 50 });
        check('brand=Apple&model=iPhone 15 → dəqiq nəticə', ads.length === 1 && ads[0].modelName === 'iPhone 15', `count=${ads.length}`);

        console.log(failed === 0 ? '\n✅ Bütün filtr testləri keçdi' : `\n❌ ${failed} test uğursuz`);
        await cleanup();
        process.exit(failed === 0 ? 0 : 1);
    } catch (err) {
        console.error('❌ Test xətası:', err.message);
        await cleanup();
        process.exit(1);
    }
})();
