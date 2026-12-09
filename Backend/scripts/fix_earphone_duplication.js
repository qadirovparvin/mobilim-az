/**
 * fix_earphone_duplication.js — "Qulaqlıq" duplikasiyasının köçürməsi.
 *
 * Problem: "Qulaqlıq" həm ayrıca kateqoriya, həm də Aksesuar-ın içində növ
 * qrupu kimi mövcud idi → eyni məhsul 2 yerdə, filtdə qarışıqlıq.
 *
 * Bu skript:
 *   1. category=Aksesuar VƏ brand-də "qulaqlıq" olan elanları tapır
 *      → category='Qulaqlıq' + müvafiq tip (TWS / Naqilli / Over-Ear...) edir.
 *   2. category='Qulaqlıq' olan, amma brand-i yeni tip siyahısında olmayan
 *      (köhnə: Apple, Samsung və s.) elanları tip-əsaslı brendə keçirir
 *      (məs. Apple AirPods Pro 2 → brand='TWS (tam simsiz)').
 *   3. specs.connectionType boşdursa, tipə uyğun doldurur.
 *
 * Təhlükəsizlik:
 *   - Defolt: DRY-RUN (yalnız hesabat, DƏYİŞİKLİK YOX).
 *   - Yazmaq üçün:  node scripts/fix_earphone_duplication.js --apply
 *   - İdempotentdir: təkrar işə salınanda 0 dəyişiklik göstərir.
 */
require('dotenv').config();
const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');

const QULAQLIQ_CATEGORY = 'Qulaqlıq';

// Elan formasındakı tip dəyərləri (catalog.js 'Qulaqlıq' açarları ilə eyni)
const TYPES = {
    TWS: 'TWS (tam simsiz)',
    WIRED: 'Naqilli',
    OVER_EAR: 'Qulaq üstü (Over-Ear)',
    IN_EAR: 'Qulaqdaxili (In-Ear)',
    MIC: 'Qulaqlıqlı mikrofon'
};

const TYPE_VALUES = Object.values(TYPES);

// Model/titul mətninə görə tip təyini
function detectHeadphoneType(ad) {
    const text = [ad.modelName, ad.title, ad.brand, ad.description]
        .filter(Boolean).join(' ').toLowerCase();

    // Over-Ear / on-ear
    if (/airpods max|wh-1000|wh-ch|tune [567]|solo (pro|4)|studio pro|momentum 4|accentum|hd [35]50|major [iv]|w820|life q|space one|bowie 30|quietcomfort (ultra|45)|hyperx|quantum|blackshark/.test(text)) {
        if (/hyperx|quantum|blackshark|headset|mikrofonlu/.test(text)) return TYPES.MIC;
        return TYPES.OVER_EAR;
    }
    if (/headset|call-center|qulaqlıqlı mikrofon|mikrofonlu qulaqlıq/.test(text)) return TYPES.MIC;

    // Naqilli / neckband
    if (/freelace|beats flex|tune 115|naqilli|wired|3\.5 ?mm|lightning qulaqlıq|type-c qulaqlıq/.test(text)) {
        return TYPES.WIRED;
    }

    // In-Ear (naqilli qulaqdaxili, brend modeli olmayan)
    if (/qulaqdaxili|in-ear|vakuum/.test(text) && !/airpods|buds|tws|enco|earbuds|ear \(|freebuds|linkbuds|bowie/.test(text)) {
        return TYPES.IN_EAR;
    }

    // Qalanlar demək olar ki, hamısı TWS-dür (AirPods, Buds, Enco, Earbuds...)
    if (/airpods|buds|tws|enco|earbuds|ear \(|linkbuds|bowie|liberty|qcy|soundcore|edifier|neobuds|thinkplus|lp40|xt90|xt80|minor|crossky/.test(text)) {
        return TYPES.TWS;
    }

    return null; // müəyyən edilə bilmədi
}

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    const ads = mongoose.connection.collection('ads');

    let moved = 0;      // Aksesuardan Qulaqlığa köçənlər
    let retyped = 0;    // Qulaqlıq daxilində brend→tip normallaşanlar
    const details = [];

    // ── 1. Aksesuar içindəki qulaqlıqlar → Qulaqlıq kateqoriyasına ──
    const dupAds = await ads.find({
        category: { $regex: /aksesuar/i },
        brand: { $regex: /qulaql[ıi]q/i }
    }).toArray();

    for (const ad of dupAds) {
        const type = detectHeadphoneType(ad) || TYPES.TWS;
        const update = {
            $set: {
                category: QULAQLIQ_CATEGORY,
                brand: type,
                updatedAt: new Date()
            }
        };
        if (ad.specs && !ad.specs.connectionType) {
            update.$set['specs.connectionType'] =
                type === TYPES.WIRED ? 'Naqilli (3.5 mm)' : 'Simsiz (Bluetooth / TWS)';
        }
        details.push(`[MOVE] #${ad._id} "${ad.modelName || ad.title}" — Aksesuar/${ad.brand} → Qulaqlıq/${type}`);
        if (APPLY) {
            const res = await ads.updateOne({ _id: ad._id }, update);
            if (res.modifiedCount) moved++;
        } else {
            moved++;
        }
    }

    // ── 2. Qulaqlıq elanlarının brend→tip normallaşdırılması ──
    const qulAds = await ads.find({
        category: { $regex: /qulaql/i },
        brand: { $exists: true, $nin: TYPE_VALUES }
    }).toArray();

    for (const ad of qulAds) {
        const type = detectHeadphoneType(ad);
        if (!type) {
            details.push(`[SKIP] #${ad._id} "${ad.modelName || ad.title}" — tip müəyyən olunmadı (brand: ${ad.brand})`);
            continue;
        }
        const update = { $set: { brand: type, updatedAt: new Date() } };
        if (ad.specs && !ad.specs.connectionType) {
            update.$set['specs.connectionType'] =
                type === TYPES.WIRED ? 'Naqilli (3.5 mm)' : 'Simsiz (Bluetooth / TWS)';
        }
        details.push(`[RETYPE] #${ad._id} "${ad.modelName || ad.title}" — brand: ${ad.brand} → ${type}`);
        if (APPLY) {
            const res = await ads.updateOne({ _id: ad._id }, update);
            if (res.modifiedCount) retyped++;
        } else {
            retyped++;
        }
    }

    // ── Hesabat ──
    console.log(`\nRejim: ${APPLY ? '🟢 APPLY (yazıldı)' : '🟡 DRY-RUN (dəyişiklik YOX)'}`);
    console.log(`Aksesuardan Qulaqlığa köçürülmə: ${moved}`);
    console.log(`Qulaqlıq daxilində tip normallaşdırma: ${retyped}`);
    if (details.length) {
        console.log('\nTəfərrüatlar:');
        details.forEach(d => console.log(' ' + d));
    }
    if (!APPLY && (moved || retyped)) {
        console.log('\n⚠️ Dəyişiklikləri tətbiq etmək üçün: node scripts/fix_earphone_duplication.js --apply');
    }
    if (!moved && !retyped) console.log('✅ Duplikasiya yoxdur — heç bir elan köçürülmədi.');

    await mongoose.disconnect();
    process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
