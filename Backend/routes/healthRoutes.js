/**
 * Şəkil sağlamlıq monitoru (P1 image-loss nəzarəti).
 * Son 5 elan şəklini HEAD/GET ilə yoxlayır: content-type image/* olmalıdır.
 * SVG placeholder və ya 404 → BROKEN kimi hesabat edilir.
 */
const express = require('express');
const router = express.Router();
const Ad = require('../models/Ad');
const { protect, adminOnly } = require('../middlewares/authMiddleware');
const { buildChecklist } = require('../utils/securityChecklist');
const { isCloudinaryConfigured } = require('../middlewares/cloudinaryUpload');

const IMAGE_CT_RE = /^image\/(?!svg)/i; // svg placeholder → broken

const checkOne = async (url) => {
    try {
        // lokal /uploads faylları üçün HEAD yox — GET (Express static HEAD də dəstəkləyir, amma təhlükəsiz GET)
        const res = await fetch(new URL(url, process.env.FRONTEND_URL || 'http://localhost:5000').href, { method: 'GET' });
        const ct = res.headers.get('content-type') || '';
        const buf = res.ok ? Buffer.from(await res.arrayBuffer()) : Buffer.alloc(0);
        // MAGIC BYTE yoxlaması: məzmun real şəkildirsə (webp/jpeg/png/gif) ok.
        // base64-MƏTN kimi korlanmış fayllar 200 + image/webp qaytarsa belə BROKEN sayılır.
        const { isImageBuffer } = require('../utils/imageAssetStore');
        const isRealImage = res.ok && IMAGE_CT_RE.test(ct) && isImageBuffer(buf);
        return { url, status: res.status, contentType: ct, bytes: buf.length, ok: isRealImage, magicOk: isImageBuffer(buf) };
    } catch (e) {
        return { url, status: 0, contentType: '', bytes: 0, ok: false, error: e.message };
    }
};

// @desc    Son elan şəkillərinin sağlamlıq yoxlaması
// @route   GET /api/health/images
// @access  Public (monitoring üçün — məlumat açıqlamır)
router.get('/images', async (req, res) => {
    try {
        const sample = await Ad.aggregate([
            { $match: { images: { $exists: true, $ne: [] }, status: { $ne: 'deleted' } } },
            { $sample: { size: 5 } },
            { $project: { images: 1 } }
        ]);

        const urls = [];
        for (const ad of sample) {
            for (const img of (ad.images || []).slice(0, 1)) {
                if (img) urls.push(img);
            }
        }

        const checks = [];
        for (const url of urls.slice(0, 5)) {
            checks.push(await checkOne(url));
        }

        const broken = checks.filter((c) => !c.ok).length;
        const cloudinaryMode = isCloudinaryConfigured();
        res.json({
            success: true,
            storage: {
                // Cloudinary varsa əsas saxlama oradır; yoxdursa disk + MongoDB fallback
                mode: cloudinaryMode ? 'cloudinary' : 'mongodb',
                persistent: true,
                cloudinaryConfigured: cloudinaryMode,
                // Cloudinary aktivdirsə fallback işləmir → false (monitoring gözləntisi)
                fallback: cloudinaryMode ? false : 'mongodb',
                warning: cloudinaryMode ? null : 'CLOUDINARY_URL Render Environment-da yoxdur — şəkillər MongoDB fallback ilə saxlanılır (daimidir, amma Cloudinary daha sürətlidir)'
            },
            checked: checks.length,
            ok: checks.length - broken,
            broken,
            healthy: checks.length > 0 && broken === 0,
            details: checks
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// @desc    Buraxılış (launch) yoxlaması — public, təhlükəsiz məlumat (boolean + saylar)
// @route   GET /api/health/launch-checklist
// @access  Public
router.get('/launch-checklist', async (req, res) => {
    try {
        const checklist = await buildChecklist({ includeAudit: true });
        res.json({ success: true, ...checklist });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// @desc    Təhlükəsizlik checklist (detallı) — yalnız admin
// @route   GET /api/health/security-checklist
// @access  Private/Admin
router.get('/security-checklist', protect, adminOnly, async (req, res) => {
    try {
        const checklist = await buildChecklist({ includeAudit: true });
        res.json({ success: true, requestedBy: req.user.email, ...checklist });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
