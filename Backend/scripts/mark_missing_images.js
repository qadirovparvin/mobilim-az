/**
 * CLI: /uploads/ şəkilləri itmiş elanların skanı və təmizlənməsi.
 *
 *   node scripts/mark_missing_images.js          → yalnız hesabat (dry-run)
 *   node scripts/mark_missing_images.js --apply  → DB-yə yaz (ölü URL-ləri at, imagesLost qoy)
 *
 * Qeyd: Render-dəki canlı DB üçün MONGODB_URI (Atlas) env dəyişəni ilə işə salın.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const { scanMissingImages, markMissingImages } = require('../utils/imageMaintenance');

(async () => {
    const apply = process.argv.includes('--apply');
    try {
        await connectDB();

        const report = apply
            ? await markMissingImages({ apply: true })
            : await scanMissingImages();

        console.log('─'.repeat(60));
        console.log(`Skan olunan elan: ${report.scanned}`);
        console.log(`İtkin şəkili olan elan: ${report.issues}`);
        if (apply) console.log(`Yenilənən elan: ${report.updated || 0}`);
        else console.log('(dry-run — yazmaq üçün --apply əlavə edin)');
        if (report.report && report.report.length > 0) {
            for (const item of report.report) {
                console.log(`  • [${item.adId}] "${item.title}" — ${item.deadCount} ölü URL`);
                for (const url of item.dead.slice(0, 3)) console.log(`      ${url}`);
            }
        } else {
            console.log('Itkin şəkil YOXDUR — hər şey sağlamdır ✓');
        }
        console.log('─'.repeat(60));
        process.exit(0);
    } catch (error) {
        console.error('XƏTA:', error.message);
        process.exit(1);
    }
})();
