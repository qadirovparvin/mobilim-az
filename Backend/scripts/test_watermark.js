/**
 * Watermark STANDART ölçü testi:
 *   • Bütün şəkillərdə (portrait / landşaft / pano / kiçik) mətn eni = şəkil eninin ~40%-i
 *   • Eyni nisbət → eyni standart böyüklük
 *   • -25° fırlatma və mərkəzləşmə yoxlanır
 */
const sharp = require('sharp');
const { buildWatermarkSvg, buildWatermarkBuffer, WIDTH_RATIO } = require('../utils/watermark');

const measureBbox = async (svg) => {
    const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let minX = Infinity, maxX = -1, minY = Infinity, maxY = -1;
    for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
            if (data[(y * info.width + x) * 4 + 3] > 8) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    return {
        width: maxX - minX + 1,
        height: maxY - minY + 1,
        canvasW: info.width,
        canvasH: info.height,
        minX: minX === Infinity ? 0 : minX,
        minY: minY === Infinity ? 0 : minY
    };
};

(async () => {
    const cases = [
        { w: 375, h: 500, label: 'kiçik portrait' },
        { w: 500, h: 500, label: 'kvadrat' },
        { w: 800, h: 1000, label: 'orta portrait' },
        { w: 1200, h: 2000, label: 'böyük portrait' },
        { w: 1200, h: 800, label: 'landşaft' },
        { w: 1200, h: 300, label: 'pano' }
    ];

    let allOk = true;
    const widthRatios = [];

    for (const c of cases) {
        // 1) Mətn eni nisbəti (fırlatmadan) — standart 40% (±3%)
        const flat = await measureBbox(buildWatermarkSvg(c.w, c.h, { rotate: false }));
        const widthRatio = flat.width / c.w;
        widthRatios.push(widthRatio);
        const widthOk = Math.abs(widthRatio - WIDTH_RATIO) <= 0.03;

        // 2) -25° tətbiqi: fırlatılmış bbox hərf hündürlüyündən böyük olmalıdır
        const rot = await measureBbox(buildWatermarkBuffer(c.w, c.h));
        const rotationOk = rot.height > flat.height * 1.2;

        // 3) Mərkəzləşmə (fırlatmamış variantda) — ±5%
        const centerY = flat.minY + flat.height / 2;
        const centerX = flat.minX + flat.width / 2;
        const centerOk = Math.abs(centerY - flat.canvasH / 2) < flat.canvasH * 0.05 &&
            Math.abs(centerX - flat.canvasW / 2) < flat.canvasW * 0.05;

        const ok = widthOk && rotationOk && centerOk;
        if (!ok) allOk = false;
        console.log(
            `${ok ? 'OK ' : 'BAD'} ${c.label}: şəkil=${c.w}x${c.h} | mətn eni=${flat.width}px ` +
            `(${(widthRatio * 100).toFixed(1)}%, hədəf ${(WIDTH_RATIO * 100).toFixed(0)}%) | ` +
            `hərf hündürlüyü=${flat.height}px | fırlatılmış bbox=${rot.width}x${rot.height}px | ` +
            `mərkəz=${centerOk ? '✓' : '✗'} | bucaq=${rotationOk ? '-25° ✓' : '✗'}`
        );
    }

    const spread = Math.max(...widthRatios) - Math.min(...widthRatios);
    console.log(`\nMətn eni nisbəti fərqi: ${(spread * 100).toFixed(2)}% ${spread <= 0.03 ? '→ KONSİSTENT ✓' : '→ FƏRQLİ ✗'}`);
    console.log(allOk && spread <= 0.03 ? '=== NƏTİCƏ: BÜTÜN ŞƏKİLLƏRDƏ STANDART ÖLÇÜ ✓ ===' : '=== NƏTİCƏ: PROBLEM ✗ ===');
    if (!allOk || spread > 0.03) process.exit(1);
})().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
