const { getAllowedOrigins } = require('./corsPolicy');

const splitEnvList = (value = '') =>
    String(value).split(',').map((item) => item.trim()).filter(Boolean);

const getApiOrigin = () => {
    if (process.env.API_PUBLIC_ORIGIN) return process.env.API_PUBLIC_ORIGIN;
    if (process.env.NODE_ENV === 'production') return '';
    return `http://localhost:${process.env.PORT || 5000}`;
};

const buildHelmetOptions = () => {
    const isProduction = process.env.NODE_ENV === 'production';
    const allowedOrigins = getAllowedOrigins();
    const apiOrigin = getApiOrigin();
    const paymentOrigins = splitEnvList(process.env.PAYMENT_PROVIDER_ORIGINS);
    const imageOrigins = [
        "'self'",
        'data:',
        'blob:',
        apiOrigin,
        ...allowedOrigins,
        'https://images.unsplash.com',
        'https://i.pinimg.com',
        'https://ui-avatars.com',
        ...splitEnvList(process.env.CSP_IMG_SRC)
    ].filter(Boolean);
    const connectOrigins = [
        "'self'",
        apiOrigin,
        ...allowedOrigins,
        ...paymentOrigins,
        ...splitEnvList(process.env.CSP_CONNECT_SRC)
    ].filter(Boolean);

    const directives = {
        "default-src": ["'self'"],
        "script-src": [
            "'self'",
            "'unsafe-inline'",
            'https://cdnjs.cloudflare.com',
            'https://accounts.google.com',
            'https://apis.google.com',
            'https://connect.facebook.net',
            apiOrigin,
            ...splitEnvList(process.env.CSP_SCRIPT_SRC)
        ].filter(Boolean),
        "script-src-attr": ["'unsafe-inline'"],
        "style-src": [
            "'self'",
            "'unsafe-inline'",
            'https://cdnjs.cloudflare.com',
            'https://fonts.googleapis.com',
            ...splitEnvList(process.env.CSP_STYLE_SRC)
        ],
        "img-src": [
            "'self'",
            'data:',
            'blob:',
            'https:',
            'http:',
            apiOrigin,
            'https://mobilim-az.onrender.com',
            'https://mobil-az.onrender.com',
            'https://mobilim.az',
            'https://www.mobilim.az',
            ...allowedOrigins,
            'https://images.unsplash.com',
            'https://i.pinimg.com',
            'https://ui-avatars.com',
            ...splitEnvList(process.env.CSP_IMG_SRC)
        ].filter(Boolean),
        "font-src": [
            "'self'",
            'data:',
            'https://cdnjs.cloudflare.com',
            'https://fonts.gstatic.com',
            ...splitEnvList(process.env.CSP_FONT_SRC)
        ],
        "connect-src": [
            "'self'",
            'https://*.onrender.com',
            'https://mobilim-az.onrender.com',
            'wss://*.onrender.com',
            'wss://mobilim-az.onrender.com',
            'http://localhost:5000',
            'ws://localhost:5000',
            'https://mobilim.az',
            'https://www.mobilim.az',
            'https://api.mobilim.az',
            'https://mobil-az.onrender.com',
            'wss://mobil-az.onrender.com',
            'https://accounts.google.com',
            'https://oauth2.googleapis.com',
            'https://graph.facebook.com',
            apiOrigin,
            ...allowedOrigins,
            ...(!isProduction ? ['http:', 'ws:', 'http://localhost:*', 'ws://localhost:*', 'http://127.0.0.1:*', 'ws://127.0.0.1:*'] : []),
            ...paymentOrigins,
            ...splitEnvList(process.env.CSP_CONNECT_SRC)
        ].filter(Boolean),
        "frame-src": [
            "'self'",
            'https://accounts.google.com',
            'https://www.facebook.com'
        ],
        "object-src": ["'none'"],
        "frame-ancestors": splitEnvList(process.env.CSP_FRAME_ANCESTORS).length
            ? splitEnvList(process.env.CSP_FRAME_ANCESTORS)
            : ["'none'"],
        "base-uri": ["'self'"],
        "form-action": [
            "'self'",
            'https://*.onrender.com',
            'https://mobilim-az.onrender.com',
            'https://mobil-az.onrender.com',
            'https://mobilim.az',
            'https://www.mobilim.az',
            ...allowedOrigins,
            ...paymentOrigins
        ],
        // HTTPS-də işləyəndə http subresource-ləri https-ə yüksəldir (güvenlik üçün yaxşıdır).
        // Amma sayt hələ HTTP üzərindədirsə (məs. IP ilə, sertifikatdan əvvəl) bu direktiv
        // brauzerin CSS/JS/şəkil yükləmələrini POZUR (hamısı https://-ə upgrade olunur və uğursuz olur).
        // Söndürmək üçün: CSP_UPGRADE_INSECURE=false
        // HELMET QAYDASI: direktivə null vermək → helmet-in default-u silinir.
        // (Əvvəl null açarları buradan silirdik → helmet default-da upgrade-insecure-requests
        //  yenidən əlavə edirdi və HTTP/IP dövründə şəkil/CSS yükləmələri pozulurdu.)
        "upgrade-insecure-requests":
            (isProduction && process.env.CSP_UPGRADE_INSECURE !== 'false') ? [] : null
    };

    return {
        contentSecurityPolicy: {
            useDefaults: true,
            directives
        },
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: 'cross-origin' }
    };
};

module.exports = { buildHelmetOptions };
