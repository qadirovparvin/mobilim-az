/**
 * Marka/model placeholder validasiyası testi.
 * "Bütün markalar" / "Bütün modellər" / "Digər" kimi dəyərlərlə elan yaradıla bilməz.
 *
 * İstifadə: node tests/brand-model-validation.test.js
 */
const assert = require('assert');
const { createAd } = require('../controllers/adController');

const baseBody = {
    category: 'Telefon',
    price: '100',
    city: 'Bakı',
    contactPhone: '0501234567',
    description: 'Test',
    images: ['/uploads/test.jpg'],
    specs: {}
};

let lastStatus = 0;
let lastPayload = null;

const mockRes = {
    status(code) { lastStatus = code; return mockRes; },
    json(payload) { lastPayload = payload; return mockRes; }
};

const runCase = async (name, overrides) => {
    lastStatus = 0;
    lastPayload = null;
    const req = {
        body: { ...baseBody, ...overrides },
        user: { _id: '000000000000000000000001', role: 'user' },
        files: [],
        get: () => ''
    };
    await createAd(req, mockRes, (err) => { if (err) throw err; });
    assert.strictEqual(lastStatus, 400, `${name}: status 400 gözlənilirdi, alındı ${lastStatus}`);
    assert.strictEqual(lastPayload.message, 'Zəhmət olmasa konkret marka və model seçin', `${name}: mesaj uyğun deyil`);
    console.log(`✓ ${name}`);
};

(async () => {
    await runCase('brand="all" rədd edilir', { brand: 'all', modelName: 'iPhone 15' });
    await runCase('modelName="all" rədd edilir', { brand: 'Apple', modelName: 'all' });
    await runCase('modelName="Bütün modellər" rədd edilir', { brand: 'Apple', modelName: 'Bütün modellər' });
    await runCase('brand="Digər" rədd edilir', { brand: 'Digər', modelName: 'iPhone 15' });
    await runCase('modelName="Digər model" rədd edilir', { brand: 'Apple', modelName: 'Digər model' });
    console.log('\nbrand-model-validation testləri keçdi');
})().catch((err) => {
    console.error('❌ Test uğursuz:', err.message);
    process.exit(1);
});
