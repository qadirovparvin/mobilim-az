/**
 * Şəkil itqisi skaneri / təmizləyicisi (PART D — "disappearing images" həlli).
 *
 * Məntiq:
 *  • Cloudinary URL-ləri (https://res.cloudinary.com/...) daimidir → həmişə "alive".
 *  • /uploads/... URL-ləri iki mənbədən birində olmalıdır:
 *      1) disk (Backend/uploads) — yalnız cari boot-da yüklənənlər,
 *      2) image_assets MongoDB kolleksiyası — DAIMİ nüsxə (Render restart-da itmir).
 *    Hər ikisində yoxdursa → URL ölüdür (Render diski silinib) → elandan atılır.
 *  • Bütün şəkilləri itən elana `imagesLost: true` markeri qoyulur →
 *    admin paneldə "Şəkil itkin — yenidən yükləyin" badge göstərilir.
 *
 * Idempotentdir: təmizlənmiş elan ikinci skanda düşmür (images boş / sağlam URL).
 */
const Ad = require('../models/Ad');
const { checkImageAvailability } = require('./imageAssetStore');
const logger = require('./logger');

const UPLOAD_URL_RE = /\/uploads\//i;

/**
 * Bütün aktiv elanların şəkillərini yoxlayır, ölü /uploads/ URL-lərinin siyahısını qaytarır.
 * @returns {Promise<{scanned: number, issues: number, report: Array}>}
 */
const scanMissingImages = async () => {
    const ads = await Ad.find({
        status: { $ne: 'deleted' },
        images: { $exists: true, $ne: [] }
    }).select('title images imagesLost').lean();

    const report = [];
    let unknown = 0;
    for (const ad of ads) {
        const imgs = Array.isArray(ad.images) ? ad.images : [];
        const dead = [];
        for (const img of imgs) {
            if (!img) continue;
            // Cloudinary/data/xarici URL → daimidir; yalnız /uploads/ yoxlanılır.
            // FAİL-SAFE: 'unknown' (DB xətası) → SİLİNMİR, ayrıca hesabatda sayılır.
            const status = await checkImageAvailability(img);
            if (status === 'missing') dead.push(img);
            else if (status === 'unknown') unknown += 1;
        }
        if (dead.length > 0) {
            report.push({
                adId: String(ad._id),
                title: ad.title || '(başlıqsız)',
                deadCount: dead.length,
                dead,
                alreadyMarked: Boolean(ad.imagesLost)
            });
        }
    }
    return { scanned: ads.length, issues: report.length, unknown, report };
};

/**
 * Ölü şəkil URL-lərini elanlardan təmizləyir və imagesLost markerini qoyur.
 * @param {{apply?: boolean}} opts apply=true → DB-yə yaz; əks halda yalnız hesabat
 * @returns {Promise<{scanned: number, issues: number, updated: number, report: Array}>}
 */
const markMissingImages = async ({ apply = false } = {}) => {
    const { scanned, issues, report } = await scanMissingImages();
    let updated = 0;

    if (apply && report.length > 0) {
        for (const item of report) {
            try {
                const ad = await Ad.findById(item.adId).select('images');
                if (!ad) continue;
                const original = Array.isArray(ad.images) ? ad.images : [];
                const kept = original.filter((img) => img && !item.dead.includes(img));
                const lost = kept.length < original.length;

                await Ad.updateOne(
                    { _id: ad._id },
                    { $set: { images: kept, imagesLost: lost } }
                );
                updated += 1;
                logger.warn(
                    `[images] itkin şəkil URL-ləri atıldı: ad=${item.adId} "${item.title}" — ` +
                    `${item.deadCount} ölü URL, ${kept.length} sağlam şəkil qaldı`
                );
            } catch (error) {
                logger.error(`[images] təmizləmə alınmadı (${item.adId}): ${error.message}`);
            }
        }
    }

    return { scanned, issues, updated, report };
};

module.exports = { scanMissingImages, markMissingImages };
