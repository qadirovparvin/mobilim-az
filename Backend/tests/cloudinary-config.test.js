/**
 * Cloudinary modulunun konfiqurasiya/parser testləri (şəbəkə tələb etmir).
 * Real yükləmə üçün CLOUDINARY_* açarları lazımdır — bu testlər onları tələb ETMİR.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const {
    isCloudinaryConfigured,
    extractPublicId,
    uploadBufferToCloudinary,
    destroyCloudinaryByUrl
} = require('../middlewares/cloudinaryUpload');

let failed = 0;
const check = (name, cond, extra = '') => {
    if (cond) console.log(`✓ ${name}`);
    else { failed++; console.log(`✗ ${name} ${extra}`); }
};

(async () => {
    const configured = isCloudinaryConfigured();
    console.log(`Cloudinary konfiqurasiya: ${configured ? 'AKTİV' : 'passiv (MongoDB fallback)'}`);

    check('extractPublicId: versiyalı URL',
        extractPublicId('https://res.cloudinary.com/demo/image/upload/v1710000000/mobilim/ads/abc-123.webp') === 'mobilim/ads/abc-123');
    check('extractPublicId: versiyasız URL',
        extractPublicId('https://res.cloudinary.com/demo/image/upload/mobilim/ads/abc-123.webp') === 'mobilim/ads/abc-123');
    check('extractPublicId: alt qovluq',
        extractPublicId('https://res.cloudinary.com/demo/image/upload/v1/mobilim/ads/2026/01/x.png') === 'mobilim/ads/2026/01/x');
    check('extractPublicId: Cloudinary olmayan URL → null',
        extractPublicId('https://mobilim-az.onrender.com/uploads/x.webp') === null);
    check('extractPublicId: boş dəyər → null', extractPublicId('') === null && extractPublicId(null) === null);

    if (!configured) {
        check('açarlar yoxdursa upload rədd edilir',
            await uploadBufferToCloudinary(Buffer.from('x'), 'test').then(() => false).catch((e) => /konfiqurasiya/i.test(e.message)));
        check('açarlar yoxdursa silmə "skipped" qaytarır',
            (await destroyCloudinaryByUrl('https://res.cloudinary.com/demo/image/upload/v1/a/b.webp')).result === 'skipped');
    } else {
        console.log('ℹ️ Açarlar mövcuddur — real yükləmə testi manual aparılmalıdır');
    }

    console.log(failed === 0 ? '\n✅ Cloudinary konfiqurasiya testləri keçdi' : `\n❌ ${failed} test uğursuz`);
    process.exitCode = failed === 0 ? 0 : 1;
})().catch((e) => { console.error('Xəta:', e.message); process.exitCode = 1; });
