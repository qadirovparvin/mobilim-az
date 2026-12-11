/**
 * Mobilim.az — şəkil watermark utiliti (proporsional, bütün şəkillərdə eyni görünən).
 *
 * Qayda (tələbə uyğun):
 *   • watermark hündürlüyü = şəkil hündürlüyünün 9%-i (500px və 2000px şəkildə eyni nisbət)
 *   • mərkəzdə, opacity 0.15, bucaq -25° (saat əksinə)
 *
 * Əvvəl: sabit 400×200 SVG hər şəkilə eyni qoyulurdu → kiçik şəkildə böyük,
 * böyük şəkildə kiçik görünürdü.
 */
const WATERMARK_TEXT = 'Mobilim.az';
const HEIGHT_RATIO = 0.09;   // şəkil hündürlüyünün 9%-i
const OPACITY = 0.15;        // şəffaflıq
const ROTATION_DEG = 25;     // -25° (SVG-də mənfi dəyər = saat əksinə)
const CAP_HEIGHT_RATIO = 0.72; // Arial bold: görünən hərf hündürlüyü ≈ 0.72 × font-size
const MIN_MARK_HEIGHT = 12;    // bundan kiçik şəkildə watermark çəkilmir (çirkin görünür)

/**
 * Verilən şəkil ölçüsü üçün watermark SVG qaytarır.
 * @param {number} imageWidth  - kompozisiya ediləcək (resize-dan sonrakı) en
 * @param {number} imageHeight - kompozisiya ediləcək (resize-dan sonrakı) hündürlük
 * @param {{rotate?: boolean}} opts - rotate:false → test üçün fırlatmadan mətn (bbox = hərf hündürlüyü)
 * @returns {string|null} null → şəkil çox kiçikdir, watermark qoyulmur
 */
const buildWatermarkSvg = (imageWidth, imageHeight, opts = {}) => {
    if (!imageWidth || !imageHeight || imageWidth <= 0 || imageHeight <= 0) return null;
    const rotate = opts.rotate !== false;

    const markH = Math.round(imageHeight * HEIGHT_RATIO);
    if (markH < MIN_MARK_HEIGHT) return null;

    const textLenFactor = WATERMARK_TEXT.length * 0.58; // 'Mobilim.az' ≈ 5.8em en
    const rad = (ROTATION_DEG * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // 1) HÜNDÜRLÜK qaydası: görünən hərf hündürlüyü = şəkil hündürlüyünün 9%-i
    const heightFont = markH / CAP_HEIGHT_RATIO;
    // 2) EN qaydası: fırlatılmış watermark şəkil eninin 96%-indən geniş OLMAMALIDIR
    //    (portrait şəkillərdə 9% hündürlük eni aşırdı → avtomatik kiçilir)
    const rotatedWidthPerFont = textLenFactor * cos + CAP_HEIGHT_RATIO * sin;
    const widthFont = (imageWidth * 0.96) / rotatedWidthPerFont;

    // Görünən hərf hündürlüyü tam markH olsun deyə font = markH / 0.72
    const fontSize = Math.max(12, Math.round(Math.min(heightFont, widthFont)));

    // 'Mobilim.az' mətninin təxmini eni
    const textW = Math.round(fontSize * textLenFactor);
    const textH = Math.round(fontSize * CAP_HEIGHT_RATIO);

    let boxW, boxH;
    if (rotate) {
        // -25° fırlatma sonrası məhdudlayıcı qutu (bbox): hər iki oxda cos/sin cəmi
        const coreW = Math.ceil(textW * cos + textH * sin);
        const coreH = Math.ceil(textW * sin + textH * cos);
        // ADAPTİV pad: canvas şəkil ölçüsünü AŞMAMALIDIR (sharp composite tələbi).
        // Normal halda markH*0.4 ehtiyat; en/hündürlük sıxıldıqda pad azalır (≥0).
        const wantPad = Math.ceil(markH * 0.4);
        const padX = Math.max(0, Math.min(wantPad, Math.floor((imageWidth - coreW) / 2)));
        const padY = Math.max(0, Math.min(wantPad, Math.floor((imageHeight - coreH) / 2)));
        boxW = coreW + padX * 2;
        boxH = coreH + padY * 2;
    } else {
        boxW = textW + Math.ceil(markH * 0.4) * 2;
        boxH = textH + Math.ceil(markH * 0.4) * 2;
    }

    const cx = boxW / 2;
    const cy = boxH / 2;
    // Mətn baseline-i: görünən hərflərin mərkəzi tam canvas mərkəzində olsun
    const baselineY = Math.round(cy + fontSize * (CAP_HEIGHT_RATIO / 2));
    const transform = rotate ? ` transform="rotate(-${ROTATION_DEG} ${cx} ${cy})"` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${boxW}" height="${boxH}" viewBox="0 0 ${boxW} ${boxH}">` +
        `<text x="${cx}" y="${baselineY}" text-anchor="middle" ` +
        `font-family="Arial, 'DejaVu Sans', Helvetica, sans-serif" font-weight="800" font-size="${fontSize}" ` +
        `fill="#ffffff" fill-opacity="${OPACITY}"${transform}>${WATERMARK_TEXT}</text></svg>`;
};

/**
 * Verilən şəkil ölçüsü üçün watermark SVG buffer-i qaytarır.
 * @returns {Buffer|null} null → şəkil çox kiçikdir, watermark qoyulmur
 */
const buildWatermarkBuffer = (imageWidth, imageHeight) => {
    const svg = buildWatermarkSvg(imageWidth, imageHeight, { rotate: true });
    return svg ? Buffer.from(svg) : null;
};

module.exports = { buildWatermarkBuffer, buildWatermarkSvg, WATERMARK_TEXT, HEIGHT_RATIO, OPACITY, ROTATION_DEG };
