/**
 * Vizual nümunə: 3 müxtəlif ölçüdə şəkilə yeni watermark-u tətbiq edib
 * yekun webp-ləri temp qovluğa yazır (göz ilə yoxlamaq üçün).
 * Pipeline məntiqi uploadMiddleware.processFile ilə eynidir.
 */
const sharp = require('sharp');
const path = require('path');
const { buildWatermarkBuffer } = require('../utils/watermark');

(async () => {
    const outDir = path.join(process.env.TEMP || 'C:/Users/Gadirov/AppData/Local/Temp', 'watermark_samples');
    require('fs').mkdirSync(outDir, { recursive: true });

    const cases = [
        { w: 800, h: 1000, bg: { r: 180, g: 90, b: 60 } },
        { w: 1200, h: 2000, bg: { r: 60, g: 120, b: 180 } },
        { w: 1200, h: 800, bg: { r: 90, g: 160, b: 90 } }
    ];

    for (const c of cases) {
        const meta = { width: c.w, height: c.h };
        const targetWidth = Math.min(1200, meta.width);
        const targetHeight = Math.round(meta.height * targetWidth / meta.width);
        const wm = buildWatermarkBuffer(targetWidth, targetHeight);

        const out = await sharp({ create: { width: targetWidth, height: targetHeight, channels: 3, background: c.bg } })
            .composite([{ input: wm, gravity: 'center' }])
            .webp({ quality: 80 })
            .toBuffer();

        const file = path.join(outDir, `sample_${targetWidth}x${targetHeight}.webp`);
        require('fs').writeFileSync(file, out);
        console.log('yazıldı:', file, `(${Math.round(out.length / 1024)} KB)`);
    }
    console.log('\nNümunələr göz ilə yoxlamaq üçün hazırdır.');
})().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
