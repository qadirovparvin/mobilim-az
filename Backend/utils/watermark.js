/**
 * Mobilim.az — şəkil watermark utiliti.
 *
 * Qayda (yeni): BÜTÜN elan şəkillərində EYNİ standart ölçü —
 *   • watermark mətninin eni = şəkil eninin 40%-i
 *     (portrait, landşaft, kvadrat — hamısında eyni nisbət və eyni görünüş)
 *   • mərkəzdə, opacity 0.15, bucaq -25° (saat əksinə)
 *
 * Əvvəlki variant hündürlüyün 9%-i idi → portrait şəkillərdə (məs. 1200×2000)
 * watermark nəhəng, landşaftda (1200×800) kiçik görünürdü. İndi ölçü yalnız
 * şəkil ENİNƏ bağlıdır → bütün elanlarda standart böyüklük.
 *
 * Qeyd: bu utilit yalnız YENİ yükləmələrə tətbiq olunur; artıq yüklənmiş
 * şəkillərdə watermark şəklin içinə "yandırılıb", orijinal olmadan dəyişmək
 * mümkün deyil.
 */
const WATERMARK_TEXT = 'Mobilim.az';
const WIDTH_RATIO = 0.40;      // görünən mətn eni = şəkil eninin 40%-i (standart)
const OPACITY = 0.15;          // şəffaflıq
const ROTATION_DEG = 25;       // -25° (SVG-də mənfi dəyər = saat əksinə)
const CAP_HEIGHT_RATIO = 0.72; // Arial bold: görünən hərf hündürlüyü ≈ 0.72 × font-size
const MIN_FONT_SIZE = 10;      // bundan kiçik şəkildə watermark çəkilmir (çirkin görünür)
const MAX_WIDTH_FIT = 0.96;    // fırlatılmış watermark şəkil eninin 96%-dən geniş olmasın
const MAX_HEIGHT_FIT = 0.85;   // fırlatılmış watermark şəkil hündürlüyünün 85%-dən hündür olmasın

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

    const textLenFactor = WATERMARK_TEXT.length * 0.502; // 'Mobilim.az' ≈ 5.02em en (Arial bold, real ölçü)
    const rad = (ROTATION_DEG * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // 1) STANDART ÖLÇÜ: mətn eni = şəkil eninin 40%-i (hər şəkildə eyni)
    const widthFont = (imageWidth * WIDTH_RATIO) / textLenFactor;

    // 2) Təhlükəsizlik limitləri: çox ensiz/çox alçaq şəkillərdə kənara çıxmasın
    const rotatedWidthPerFont = textLenFactor * cos + CAP_HEIGHT_RATIO * sin;
    const rotatedHeightPerFont = textLenFactor * sin + CAP_HEIGHT_RATIO * cos;
    const fitWidthFont = (imageWidth * MAX_WIDTH_FIT) / rotatedWidthPerFont;
    const fitHeightFont = (imageHeight * MAX_HEIGHT_FIT) / rotatedHeightPerFont;

    const fontSize = Math.round(Math.min(widthFont, fitWidthFont, fitHeightFont));
    if (fontSize < MIN_FONT_SIZE) return null;

    // 'Mobilim.az' mətninin təxmini eni/hündürlüyü
    const textW = Math.round(fontSize * textLenFactor);
    const textH = Math.round(fontSize * CAP_HEIGHT_RATIO);

    let boxW, boxH;
    if (rotate) {
        // -25° fırlatma sonrası məhdudlayıcı qutu (bbox): hər iki oxda cos/sin cəmi
        const coreW = Math.ceil(textW * cos + textH * sin);
        const coreH = Math.ceil(textW * sin + textH * cos);
        // ADAPTİV pad: canvas şəkil ölçüsünü AŞMAMALIDIR (sharp composite tələbi).
        const wantPad = Math.ceil(textH * 0.4);
        const padX = Math.max(0, Math.min(wantPad, Math.floor((imageWidth - coreW) / 2)));
        const padY = Math.max(0, Math.min(wantPad, Math.floor((imageHeight - coreH) / 2)));
        boxW = coreW + padX * 2;
        boxH = coreH + padY * 2;
    } else {
        boxW = textW + Math.ceil(textH * 0.4) * 2;
        boxH = textH + Math.ceil(textH * 0.4) * 2;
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

module.exports = { buildWatermarkBuffer, buildWatermarkSvg, WATERMARK_TEXT, WIDTH_RATIO, OPACITY, ROTATION_DEG };
