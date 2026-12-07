const DEFAULT_DEV_ORIGINS = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5501',
    'http://127.0.0.1:5501',
    'http://localhost:5502',
    'http://127.0.0.1:5502'
];

// DƏQİQ uyğunluq siyahısı — substring yox!
// Əvvəl `origin.includes('mobilim.az')` istifadə olunurdu və
// `https://mobilim.az.evil.com` kimi domenləri keçirirdi (CORS bypass).
const EXACT_ALLOWED_ORIGINS = new Set([
    'https://mobilim-az.onrender.com',
    'https://mobil-az.onrender.com',
    'https://mobilim.az',
    'https://www.mobilim.az'
]);

const TRUSTED_HOSTS = new Set(['mobilim.az', 'www.mobilim.az']);

const parseOriginList = (originStr) => {
    if (!originStr || typeof originStr !== 'string') return [];
    return originStr.split(',').map((origin) => origin.trim()).filter(Boolean);
};

const getAllowedOrigins = () => {
    const rawOrigins = process.env.CORS_ORIGINS !== undefined
        ? process.env.CORS_ORIGINS
        : process.env.ALLOWED_ORIGINS;

    if (rawOrigins !== undefined) {
        return parseOriginList(rawOrigins);
    }

    return process.env.NODE_ENV !== 'production'
        ? [...DEFAULT_DEV_ORIGINS]
        : [];
};

const isOriginAllowed = (origin) => {
    // In development or when explicitly enabled, allow missing origin or 'null' (e.g., file:// protocol)
    const allowNoOrigin = process.env.CORS_ALLOW_NO_ORIGIN === undefined
        ? process.env.NODE_ENV !== 'production'
        : process.env.CORS_ALLOW_NO_ORIGIN === 'true';

    if ((!origin || origin === 'null') && allowNoOrigin) {
        return true;
    }

    // In development, allow any localhost, 127.0.0.1, or local LAN IP (192.168.x.x, 10.x.x.x, 172.16-31.x.x) port (5500, 5501, 5502, 5503, 3000, 5000, 8080, etc.)
    if (process.env.NODE_ENV !== 'production' && origin) {
        if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
            return true;
        }
    }

    // ── Dəqiq uyğunluq (substring YOXDUR) ────────────────────────
    if (EXACT_ALLOWED_ORIGINS.has(origin)) return true;

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(origin)) return true;

    // HTTPS + dəqiq hostname (mobilim.az və ya www.mobilim.az)
    if (origin && origin.startsWith('https://')) {
        try {
            const host = new URL(origin).hostname.toLowerCase();
            return TRUSTED_HOSTS.has(host);
        } catch (_) {
            return false;
        }
    }

    return false;
};

const buildCorsOptions = () => ({
    origin(origin, callback) {
        if (isOriginAllowed(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-CSRF-Signed-Token', 'X-Requested-With', 'Accept', 'Origin', 'Cache-Control', 'Pragma']
});

module.exports = {
    DEFAULT_DEV_ORIGINS,
    buildCorsOptions,
    getAllowedOrigins,
    isOriginAllowed
};

