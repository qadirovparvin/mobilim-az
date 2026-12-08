/**
 * Placeholder marka/model dəyərləri olan elanları tapır.
 *
 * "Bütün markalar", "Bütün modellər", "Digər", "Digər model" kimi dəyərlər
 * real marka/model deyil — bu elanlar moderasiya üçün işarələnməlidir.
 *
 * İstifadə:
 *   node scripts/flag_placeholder_ads.js            # yalnız hesabat (read-only)
 *   node scripts/flag_placeholder_ads.js --apply    # aktiv elanları "pending" statusuna keçirir
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Ad = require('../models/Ad');

const APPLY = process.argv.includes('--apply');

const normalize = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

const PLACEHOLDER_BRANDS = new Set([
    'all', 'bütün', 'butun', 'bütün markalar', 'butun markalar',
    'digər', 'diger', 'digər marka', 'diger marka'
]);
const PLACEHOLDER_MODELS = new Set([
    'all', 'bütün', 'butun', 'bütün modellər', 'butun modeller', 'bütün modeller',
    'butun modellər', 'digər model', 'diger model', 'digər', 'diger'
]);

const isPlaceholderBrand = (value) => PLACEHOLDER_BRANDS.has(normalize(value));
const isPlaceholderModel = (value) => PLACEHOLDER_MODELS.has(normalize(value));

async function run() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB bağlantısı quruldu');

        const ads = await Ad.find({ status: { $ne: 'deleted' } })
            .select('_id brand modelName status category createdAt')
            .lean();

        const flagged = ads.filter((ad) => isPlaceholderBrand(ad.brand) || isPlaceholderModel(ad.modelName));

        if (!flagged.length) {
            console.log('✅ Placeholder marka/model dəyəri olan elan tapılmadı.');
            await mongoose.connection.close();
            return;
        }

        console.log(`⚠️  ${flagged.length} elan review tələb edir:\n`);
        flagged.forEach((ad) => {
            console.log(
                `- ${ad._id} | ${ad.brand} / ${ad.modelName} | status: ${ad.status} | ${ad.category || '-'}`
            );
        });

        if (APPLY) {
            const ids = flagged.filter((ad) => ad.status !== 'pending').map((ad) => ad._id);
            if (ids.length) {
                const result = await Ad.updateMany(
                    { _id: { $in: ids }, status: { $ne: 'deleted' } },
                    { $set: { status: 'pending' } }
                );
                console.log(`\n🔁 ${result.modifiedCount} elan "pending" statusuna keçirildi.`);
            } else {
                console.log('\nℹ️  Dəyişdirilməli elan yoxdur.');
            }
        } else {
            console.log('\nℹ️  Heç bir dəyişiklik edilmədi. Tətbiq üçün --apply parametrini istifadə edin.');
        }

        await mongoose.connection.close();
    } catch (err) {
        console.error('❌ Xəta:', err.message);
        process.exitCode = 1;
        try { await mongoose.connection.close(); } catch (e) {}
    }
}

run();
