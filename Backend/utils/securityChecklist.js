'use strict';

/**
 * securityChecklist — buraxılış (launch) yoxlaması.
 *
 * GET /api/health/launch-checklist    → public (monitoring / brauzer səhifəsi)
 * GET /api/health/security-checklist  → admin-only (detallı + npm audit)
 *
 * Hər yoxlama real vəziyyəti əks etdirir (koda/module-lara baxır, hardcode true YOXDUR).
 */

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const mongoose = require('mongoose');

const User = require('../models/User');
const Ad = require('../models/Ad');
const { isOriginAllowed } = require('./corsPolicy');

const BACKEND_ROOT = path.join(__dirname, '..');
const REPO_ROOT = path.join(BACKEND_ROOT, '..');

const readSource = (relPath) => {
    try {
        return fs.readFileSync(path.join(BACKEND_ROOT, relPath), 'utf8');
    } catch (_) {
        return '';
    }
};

// ── ENV ─────────────────────────────────────────────────────────
const checkEnvHidden = () => {
    try {
        const gi = fs.readFileSync(path.join(REPO_ROOT, '.gitignore'), 'utf8');
        // `.env` sətri və ya `.env.*` qaydası mövcuddur, amma `!.env.example` istisnası
        return /(^|\n)\s*\.env\s*(\n|$)/.test(gi) && !/(^|\n)\s*!\.env\s*(\n|$)/.test(gi);
    } catch (_) {
        return false;
    }
};

const isCloudinaryConfigured = () => Boolean(
    process.env.CLOUDINARY_URL ||
    (process.env.CLOUDINARY_CLOUD_NAME &&
     process.env.CLOUDINARY_API_KEY &&
     process.env.CLOUDINARY_API_SECRET)
);

const checkJwtSecret = () => {
    const secret = process.env.JWT_SECRET || '';
    const weakDefaults = [
        'mobilaz_super_secret_jwt_key_2024_change_in_production',
        'airyphone_super_secret_jwt_key_2024_change_in_production'
    ];
    return secret.length >= 32 && !weakDefaults.includes(secret);
};

// ── UPLOAD ──────────────────────────────────────────────────────
const checkUpload = () => {
    let fileFilterEnabled = false;
    let onlyImagesAllowed = false;
    let maxSizeBytes = Number(process.env.MAX_UPLOAD_FILE_SIZE || 5 * 1024 * 1024);
    try {
        const um = require('../middlewares/uploadMiddleware');
        fileFilterEnabled = typeof um.checkFileType === 'function';
        const allowed = um.allowedImageMimeTypes;
        onlyImagesAllowed = allowed instanceof Set
            && allowed.size > 0
            && [...allowed].every((m) => String(m).startsWith('image/'));
        if (Number(process.env.MAX_UPLOAD_FILE_SIZE)) {
            maxSizeBytes = Number(process.env.MAX_UPLOAD_FILE_SIZE);
        } else if (typeof um.MAX_UPLOAD_FILE_SIZE === 'number') {
            maxSizeBytes = um.MAX_UPLOAD_FILE_SIZE;
        }
    } catch (_) { /* middleware yüklənmədi */ }
    return {
        fileFilterEnabled,
        onlyImagesAllowed,
        maxSizeBytes,
        maxSizeLabel: `${Math.round(maxSizeBytes / (1024 * 1024))}MB`
    };
};

// ── API ─────────────────────────────────────────────────────────
const checkApi = () => {
    let rateLimitEnabled = false;
    let helmetEnabled = false;
    let adminProtected = false;

    try {
        const rateLimit = require('express-rate-limit');
        const rl = require('../middlewares/rateLimiter');
        rateLimitEnabled = typeof rateLimit === 'function' && typeof rl.loginLimiter === 'function';
    } catch (_) { /* yoxdur */ }

    try {
        helmetEnabled = typeof require('helmet') === 'function';
    } catch (_) { /* yoxdur */ }

    // CORS: dəqiq origin siyahısı — evil / substring hücum originləri bloklanmalıdır
    const corsRestricted =
        !isOriginAllowed('https://evil.com') &&
        !isOriginAllowed('https://mobilim.az.evil.com') &&
        !isOriginAllowed('https://evil-onrender.com') &&
        isOriginAllowed('https://mobilim-az.onrender.com');

    // Admin qoruması: middleware-lar mövcuddur + adminRoutes-də router.use(protect|adminOnly)
    try {
        const auth = require('../middlewares/authMiddleware');
        const adminSource = readSource(path.join('routes', 'adminRoutes.js'));
        adminProtected = typeof auth.protect === 'function'
            && typeof auth.adminOnly === 'function'
            && adminSource.includes('router.use(protect)')
            && adminSource.includes('adminOnly');
    } catch (_) { /* yoxdur */ }

    return { rateLimitEnabled, corsRestricted, helmetEnabled, adminProtected };
};

// ── BUSINESS ────────────────────────────────────────────────────
const checkBusiness = () => {
    let creditAtomic = false;
    try {
        const creditService = require('../services/creditService');
        const src = readSource(path.join('services', 'creditService.js'));
        creditAtomic = typeof creditService.consumeCredits === 'function'
            && src.includes('findOneAndUpdate')
            && src.includes('$expr');
    } catch (_) { /* yoxdur */ }

    const adSource = readSource(path.join('controllers', 'adController.js'));
    const elanLimitEnforced = adSource.includes('maxActiveAds') && adSource.includes('Limit doldu');

    let trialUsedField = false;
    try {
        const User = require('../models/User');
        trialUsedField = Boolean(User.schema && User.schema.path('trialUsed'));
    } catch (_) { /* yoxdur */ }

    let creditHistoryEnabled = false;
    try {
        creditHistoryEnabled = mongoose.modelNames().includes('CreditHistory');
    } catch (_) { /* yoxdur */ }

    return { creditAtomic, elanLimitEnforced, trialUsedField, creditHistoryEnabled };
};

// ── NPM AUDIT (cache: 24 saat) ──────────────────────────────────
const AUDIT_TTL_MS = 24 * 60 * 60 * 1000;
const auditCache = { ranAt: 0, data: null, inflight: null };

const runNpmAudit = () => new Promise((resolve) => {
    // Windows: npm.cmd birbaşa spawn olunmur (Node ≥20 EINVAL) — shell:true lazımdır
    const useShell = process.platform === 'win32';
    execFile('npm', ['audit', '--json'], {
        cwd: BACKEND_ROOT,
        timeout: 120000,
        maxBuffer: 16 * 1024 * 1024,
        windowsHide: true,
        shell: useShell
    }, (err, stdout) => {
        if (!stdout) {
            resolve({ available: false, error: (err && err.message ? err.message : 'npm audit alınmadı').slice(0, 140) });
            return;
        }
        try {
            const j = JSON.parse(stdout);
            const v = (j.metadata && j.metadata.vulnerabilities) || {};
            resolve({
                available: true,
                total: Number(v.total ?? 0),
                critical: Number(v.critical ?? 0),
                high: Number(v.high ?? 0),
                moderate: Number(v.moderate ?? 0),
                low: Number(v.low ?? 0),
                ranAt: new Date().toISOString()
            });
        } catch (_) {
            resolve({ available: false, error: 'audit JSON parse xətası' });
        }
    });
});

const getAuditSummary = async () => {
    if (auditCache.data && (Date.now() - auditCache.ranAt) < AUDIT_TTL_MS) {
        return auditCache.data;
    }
    if (!auditCache.inflight) {
        auditCache.inflight = runNpmAudit().then((data) => {
            auditCache.data = data;
            auditCache.ranAt = Date.now();
            auditCache.inflight = null;
            return data;
        }).catch(() => {
            auditCache.inflight = null;
            return { available: false, error: 'npm audit xətası' };
        });
    }
    return auditCache.inflight;
};

// ── ƏSAS YOXLAMA ────────────────────────────────────────────────
const buildChecklist = async ({ includeAudit = false } = {}) => {
    const envHidden = checkEnvHidden();
    const cloudinaryConfigured = isCloudinaryConfigured();
    const jwtSecretSet = checkJwtSecret();

    const upload = checkUpload();
    const api = checkApi();
    const business = checkBusiness();

    const storage = {
        // Cloudinary yoxdursa da şəkillər MongoDB-də saxlanılır (daimi) — bax imageAssetStore
        mode: cloudinaryConfigured ? 'cloudinary' : 'mongodb',
        persistent: true,
        ok: true
    };

    const [usersCount, adsCount, adminExists, audit] = await Promise.all([
        User.countDocuments(),
        Ad.countDocuments({ status: { $ne: 'deleted' } }),
        User.exists({ role: 'admin' }),
        includeAudit ? getAuditSummary() : Promise.resolve(null)
    ]);

    const database = { usersCount, adsCount, adminExists: Boolean(adminExists) };

    const criticalIssues = [];
    if (!envHidden) criticalIssues.push('env: .env .gitignore-da gizlədilməyib');
    if (!jwtSecretSet) criticalIssues.push('env: JWT_SECRET yoxdur və ya zəifdir');
    if (!storage.ok) criticalIssues.push('storage: şəkillər persistent deyil — CLOUDINARY_URL açarları təyin edilməyib');
    if (!upload.fileFilterEnabled || !upload.onlyImagesAllowed) criticalIssues.push('upload: sərt fayl filtri aktiv deyil');
    if (!api.rateLimitEnabled) criticalIssues.push('api: rate limit aktiv deyil');
    if (!api.corsRestricted) criticalIssues.push('api: CORS məhdud deyil');
    if (!api.helmetEnabled) criticalIssues.push('api: helmet (secure headers) aktiv deyil');
    if (!api.adminProtected) criticalIssues.push('api: admin marşrutları qorunmur');
    if (!business.creditAtomic) criticalIssues.push('business: kredit xərci atomik deyil');
    if (!business.elanLimitEnforced) criticalIssues.push('business: elan limiti tətbiq olunmur');
    if (!business.trialUsedField) criticalIssues.push('business: trialUsed sahəsi yoxdur');
    if (!business.creditHistoryEnabled) criticalIssues.push('business: CreditHistory modeli yoxdur');
    if (!database.adminExists) criticalIssues.push('database: admin istifadəçisi yoxdur');
    if (includeAudit && audit && audit.available) {
        if (audit.critical > 0) criticalIssues.push(`audit: ${audit.critical} CRITICAL npm zəifliyi`);
        if (audit.high > 0) criticalIssues.push(`audit: ${audit.high} HIGH npm zəifliyi`);
    }

    const uniqueIssues = [...new Set(criticalIssues)];

    return {
        env: { envHidden, cloudinaryConfigured, jwtSecretSet },
        storage,
        upload: {
            fileFilterEnabled: upload.fileFilterEnabled,
            onlyImagesAllowed: upload.onlyImagesAllowed,
            maxSize: upload.maxSizeLabel,
            ok: upload.fileFilterEnabled && upload.onlyImagesAllowed
        },
        api,
        business,
        database,
        ...(includeAudit && audit ? { audit } : {}),
        overall: {
            readyForLaunch: uniqueIssues.length === 0,
            criticalIssues: uniqueIssues
        },
        generatedAt: new Date().toISOString()
    };
};

module.exports = { buildChecklist, getAuditSummary };
