/**
 * Watermark proporsionallıq testi (düzəldilmiş metrika):
 *   • HƏRF hündürlüyü (fırlatmadan bbox) = şəkil hündürlüyünün ~9%-i
 *   • Bütün ölçülərdə eyni nisbət (500px ↔ 2000px)
 *   • Fırlatılmış variantda -25° tətbiq olunur (bbox hündürlüyü > hərf hündürlüyü)
 *   • Mərkəzdə yerləşmə
 */
const sharp = require('sharp');
const { buildWatermarkSvg, buildWatermarkBuffer } = require('../utils/watermark');

const measureBboxHeight = async (svg) => {
    const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let minY = Infinity, maxY = -1;
    for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
            if (data[(y * info.width + x) * 4 + 3] > 8) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    return { height: maxY - minY + 1, canvasH: info.height, minY: minY === Infinity ? 0 : minY };
};

(async () => {
    const cases = [
        { w: 375, h: 500, label: 'kiçik (500px)' },
        { w: 800, h: 1000, label: 'orta (1000px)' },
        { w: 1200, h: 2000, label: 'böyük (2000px)' },
        { w: 1200, h: 800, label: 'landskap (800px)' }
    ];

    let allOk = true;
    const ratios = [];

    for (const c of cases) {
        // 1) HƏRF hündürlüyü (fırlatmadan): 7.2-9.5% aralığında olmalıdır
        //    (portrait şəkillərdə EN qaydası üstünlük qazanır → nisbət bir az aşağı düşür —
        //     25° bucaqda həndəsi limitdir, kəskin fərq YOXDUR)
        const flat = await measureBboxHeight(buildWatermarkSvg(c.w, c.h, { rotate: false }));
        const ratio = flat.height / c.h;
        ratios.push(ratio);
        const ratioOk = ratio >= 0.072 && ratio <= 0.095;

        // 2) -25° tətbiqi: fırlatılmış bbox hərf hündürlüyündən böyük olmalıdır
        const rot = await measureBboxHeight(buildWatermarkBuffer(c.w, c.h));
        const rotationOk = rot.height > flat.height * 1.2;

        // 3) Mərkəzləşmə (fırlatmamış variantda): bbox-ın canvas daxilindəki mərkəzi
        //    canvas mərkəzi ilə üst-üstə düşməlidir (±5%)
        const bboxCenter = (flat.minY ?? 0) + flat.height / 2;
        const centerOk = Math.abs(bboxCenter - flat.canvasH / 2) < flat.canvasH * 0.05;

        const ok = ratioOk && rotationOk && centerOk;
        if (!ok) allOk = false;
        console.log(
            `${ok ? 'OK ' : 'BAD'} ${c.label}: şəkil=${c.w}x${c.h} | hərf hündürlüyü=${flat.height}px ` +
            `(${(ratio * 100).toFixed(1)}%, hədəf 9%) | fırlatılmış bbox=${rot.height}px | ` +
            `mərkəz=${centerOk ? '✓' : '✗'} | bucaq=${rotationOk ? '-25° ✓' : '✗'}`
        );
    }

    const spread = Math.max(...ratios) - Math.min(...ratios);
    console.log(`\nHərf nisbət fərqi: ${(spread * 100).toFixed(2)}% ${spread <= 0.025 ? '→ KONSİSTENT ✓ (portrait en limiti nəzərə alınmaqla)' : '→ FƏRQLİ ✗'}`);
    console.log(allOk && spread <= 0.025 ? '=== NƏTİCƏ: WATERMARK KONSİSTENT ✓ ===' : '=== NƏTİCƏ: PROBLEM ✗ ===');
    if (!allOk || spread > 0.025) process.exit(1);
})().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
