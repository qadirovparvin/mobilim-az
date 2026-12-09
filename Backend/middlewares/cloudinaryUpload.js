/**
 * Cloudinary inteqrasiyası — şəkillərin DAİMİ saxlanması.
 *
 * Niyə lazımdır: Render-in diski müvəqqətidir (deploy/restart-da silinir).
 * Cloudinary açarları təyin olunanda bütün yeni şəkillər birbaşa Cloudinary-yə
 * yüklənir və URL-lər `https://res.cloudinary.com/...` formasında DB-yə yazılır.
 *
 * Dəstəklənən konfiqurasiya:
 *   1) CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
 *   2) CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET
 *
 * Açarlar yoxdursa bu modul passiv qalır; uploadMiddleware MongoDB fallback-inə keçir.
 */
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const logger = require('../utils/logger');

const CLOUDINARY_URL = process.env.CLOUDINARY_URL;
const CLOUDINARY_CONFIGURED = Boolean(
    CLOUDINARY_URL ||
    (process.env.CLOUDINARY_CLOUD_NAME &&
     process.env.CLOUDINARY_API_KEY &&
     process.env.CLOUDINARY_API_SECRET)
);

const DEFAULT_FOLDER = process.env.CLOUDINARY_FOLDER || 'mobilim/ads';
const DEFAULT_FORMAT = 'webp';

const isCloudinaryConfigured = () => CLOUDINARY_CONFIGURED;

const configureCloudinary = () => {
    if (!CLOUDINARY_CONFIGURED) return false;
    if (process.env.CLOUDINARY_CLOUD_NAME) {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
            secure: true
        });
    } else {
        // SDK CLOUDINARY_URL-i özü oxuyur; secure:true əlavə olunur
        cloudinary.config({ secure: true });
    }
    return true;
};

if (configureCloudinary()) {
    console.log('☁️ Cloudinary aktif — şəkillər persistent saxlanılacaq (Render restart-da itmir)');
} else {
    console.log('⚠️ Cloudinary konfiqurasiyası yoxdur — şəkillər disk + MongoDB-də saxlanılır (DB nüsxəsi daimidir)');
}

// Cloudinary public_id yalnız hərf/rəqəm/-/_ və "/" ola bilər
const sanitizePublicId = (value, fallbackPrefix = 'image') => {
    const base = String(value || '')
        .replace(/\\/g, '/')
        .replace(/^\/+/, '')
        .replace(/[^a-zA-Z0-9/_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^[-/]+|[-/]+$/g, '');
    return base || `${fallbackPrefix}-${crypto.randomUUID()}`;
};

/**
 * Buffer-i Cloudinary-yə yükləyir.
 * @returns {Promise<{secure_url: string, public_id: string, width?: number, height?: number, bytes?: number}>}
 */
const uploadBufferToCloudinary = (buffer, publicId, options = {}) => {
    if (!CLOUDINARY_CONFIGURED) {
        return Promise.reject(new Error('Cloudinary konfiqurasiya olunmayıb'));
    }
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return Promise.reject(new Error('Yüklənəcək şəkil məlumatı boşdur'));
    }

    const uploadOptions = {
        public_id: sanitizePublicId(publicId),
        folder: options.folder || DEFAULT_FOLDER,
        format: options.format || DEFAULT_FORMAT,
        resource_type: 'image',
        overwrite: false,
        // Eyni public_id təkrar yüklənərsə xəta vermək əvəzinə mövcud resursu qaytar
        invalidate: false
    };

    return new Promise((resolve, reject) => {
        const timeoutMs = Number(process.env.CLOUDINARY_UPLOAD_TIMEOUT_MS || 45000);
        const timer = setTimeout(() => {
            reject(new Error('Cloudinary yükləmə vaxtı bitdi'));
        }, timeoutMs);

        const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, result) => {
            clearTimeout(timer);
            if (err) return reject(err);
            resolve(result);
        });

        stream.on('error', (err) => {
            clearTimeout(timer);
            reject(err);
        });

        stream.end(buffer);
    });
};

/**
 * Cloudinary URL-indən public_id çıxarır.
 * Nümunə: https://res.cloudinary.com/demo/image/upload/v1710000000/mobilim/ads/abc.webp
 *       → mobilim/ads/abc
 */
const extractPublicId = (url) => {
    if (!url || typeof url !== 'string') return null;
    let pathname;
    try {
        pathname = new URL(url).pathname;
    } catch {
        return null;
    }
    if (!/\/image\/upload\//i.test(pathname)) return null;

    const afterUpload = pathname.split(/\/image\/upload\//i)[1] || '';
    const segments = afterUpload.split('/').filter(Boolean);
    // Versiya seqmentini (v1234567890) at
    if (segments[0] && /^v\d+$/.test(segments[0])) segments.shift();
    if (segments.length === 0) return null;

    const joined = segments.join('/');
    return joined.replace(/\.[a-zA-Z0-9]+$/, '');
};

// Cloudinary-dən resursu sil (elan/avatar silinəndə çağırılır)
const destroyCloudinaryByUrl = async (url) => {
    if (!CLOUDINARY_CONFIGURED) return { result: 'skipped' };
    const publicId = extractPublicId(url);
    if (!publicId) return { result: 'skipped' };

    try {
        const result = await cloudinary.uploader.destroy(publicId, {
            resource_type: 'image',
            invalidate: true
        });
        if (result.result !== 'ok' && result.result !== 'not found') {
            logger.warn(`Cloudinary silinmədi (${publicId}): ${result.result}`);
        }
        return result;
    } catch (error) {
        logger.warn(`Cloudinary silinmə xətası (${publicId}): ${error.message}`);
        return { result: 'error', error: error.message };
    }
};

module.exports = {
    CLOUDINARY_CONFIGURED,
    CLOUDINARY_FOLDER: DEFAULT_FOLDER,
    isCloudinaryConfigured,
    configureCloudinary,
    uploadBufferToCloudinary,
    extractPublicId,
    destroyCloudinaryByUrl
};
