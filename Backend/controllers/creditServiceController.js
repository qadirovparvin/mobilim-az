/**
 * Kredit əsaslı reklam xidmətləri controller-i.
 * Balans: subscriptionCredits (əvvəl) → permanentCredits (sonra).
 * Qayda: bir elanda eyni anda yalnız BİR aktiv kampaniya.
 */
const Ad = require('../models/Ad');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const creditService = require('../services/creditService');
const { SERVICES, SERVICE_KEYS } = require('../config/creditServices');
const { validateObjectIdParam } = require('../utils/securityValidation');

const CAMPAIGN_ACTIVE = (ad, now = new Date()) =>
    (ad.promotionExpiresAt && new Date(ad.promotionExpiresAt) > now) ||
    (ad.urgentSaleUntil && new Date(ad.urgentSaleUntil) > now) ||
    (ad.dominanceUntil && new Date(ad.dominanceUntil) > now) ||
    (Array.isArray(ad.scheduledBumps) && ad.scheduledBumps.length > 0);

// @desc    Kredit balansı + xidmət kataloqu
// @route   GET /api/credits/overview
// @access  Private
const getCreditsOverview = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id).select('subscriptionCredits subscriptionCreditsExpireAt permanentCredits miniBonusGranted');
        const summary = creditService.getCreditSummary(user);
        res.json({
            success: true,
            balance: summary,
            services: SERVICE_KEYS.map((key) => ({ key, ...SERVICES[key] }))
        });
    } catch (error) { next(error); }
};

// @desc    Elana kredit xidməti tətbiq et
// @route   POST /api/credits/ads/:adId/activate
// @access  Private
const activateService = async (req, res, next) => {
    try {
        validateObjectIdParam('adId');
        const adId = req.params.adId;
        const serviceKey = String(req.body.serviceKey || '').trim().toUpperCase();
        const service = SERVICES[serviceKey];

        if (!service) {
            return res.status(400).json({ success: false, message: 'Naməlum xidmət növü' });
        }

        const ad = await Ad.findOne({ _id: adId, status: { $ne: 'deleted' } });
        if (!ad) return res.status(404).json({ success: false, message: 'Elan tapılmadı' });

        if (String(ad.author) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Bu elan üçün xidmət aktivləşdirmək hüququnuz yoxdur' });
        }
        if (ad.status !== 'active') {
            return res.status(400).json({ success: false, message: 'Yalnız aktiv elanlar üçün xidmət alın bilər' });
        }

        // Bir elanda eyni anda bir aktiv kampaniya qaydası
        const now = new Date();
        if (CAMPAIGN_ACTIVE(ad, now)) {
            return res.status(400).json({
                success: false,
                message: 'Bu elanda artıq aktiv kampaniya var. Bitdikdən sonra yenisini seçə bilərsiniz.'
            });
        }

        // Balans yoxla + kredit xərci (subscription əvvəl, sonra permanent) — ATOMİK
        const spend = await creditService.consumeCredits(req.user._id, service.credits, `${service.label} — ${ad.brand || ''} ${ad.modelName || ''}`, { ad: ad._id, serviceKey });
        if (!spend) {
            return res.status(400).json({
                success: false,
                message: `Kredit balansınız kifayət etmir. Lazım: ${service.credits} kredit.`
            });
        }

        const DAY = 24 * 60 * 60 * 1000;
        let note = service.label;

        switch (serviceKey) {
            case 'FLASH_BOOST': {
                ad.createdAt = now;
                ad.boostedAt = now;
                ad.isBoosted = true;
                ad.promotionType = 'BumpUp';
                ad.promotionStartedAt = now;
                ad.promotionExpiresAt = new Date(now.getTime() + 3 * DAY);
                ad.boostCount = (ad.boostCount || 0) + 1;
                ad.scheduledBumps = [new Date(now.getTime() + DAY), new Date(now.getTime() + 2 * DAY)];
                break;
            }
            case 'URGENT_SALE': {
                ad.urgentSaleUntil = new Date(now.getTime() + 3 * DAY);
                break;
            }
            case 'VIP_SHOWCASE_3': {
                ad.promotionType = 'VIP';
                ad.promotionStartedAt = now;
                ad.promotionExpiresAt = new Date(now.getTime() + 3 * DAY);
                note = '3 Günlük VIP Vitrini';
                break;
            }
            case 'VIP_SHOWCASE_7': {
                ad.promotionType = 'VIP';
                ad.promotionStartedAt = now;
                ad.promotionExpiresAt = new Date(now.getTime() + 7 * DAY);
                note = '7 Günlük VIP Vitrini';
                break;
            }
            case 'SMART_BOOST': {
                const best = creditService.nextSmartBoostTime(now);
                ad.scheduledBumps = [best];
                ad.boostedAt = now;
                ad.isBoosted = true;
                ad.promotionType = 'BumpUp';
                ad.promotionStartedAt = now;
                ad.promotionExpiresAt = new Date(now.getTime() + DAY);
                note = `Smart Boost — ${best.toLocaleString('az-AZ')}-da aktivləşəcək`;
                break;
            }
            case 'DOMINANCE_24H': {
                ad.dominanceUntil = new Date(now.getTime() + DAY);
                break;
            }
            default:
                return res.status(400).json({ success: false, message: 'Naməlum xidmət növü' });
        }

        await ad.save();

        await Transaction.create({
            user: req.user._id,
            amount: 0,
            type: 'ad_boost',
            description: `${note} (${service.credits} kredit) — ${ad.brand || ''} ${ad.modelName || ''}`,
            usedCredits: service.credits,
            creditSource: spend.used.subscription >= service.credits ? 'subscription' : 'mixed'
        });

        await Notification.create({
            user: req.user._id,
            type: 'promo',
            title: `${note} aktivləşdi! 🚀`,
            body: `${ad.brand || ''} ${ad.modelName || ''} elanınız üçün ${service.credits} kredit istifadə olundu.`,
            link: `/elan-detail.html?id=${ad._id}`
        });

        const summary = creditService.getCreditSummary(spend.user);
        return res.json({
            success: true,
            message: `${note} aktivləşdirildi! (${service.credits} kredit)`,
            service: { key: serviceKey, credits: service.credits, note },
            balance: summary,
            used: spend.used
        });
    } catch (error) { next(error); }
};

// @desc    İstifadəçinin aktiv elanları (xidmət seçimi üçün)
// @route   GET /api/credits/my-active-ads
// @access  Private
const getMyActiveAds = async (req, res, next) => {
    try {
        const now = new Date();
        const ads = await Ad.find({
            author: req.user._id,
            status: 'active'
        }).select('brand modelName price city createdAt promotionType promotionExpiresAt urgentSaleUntil dominanceUntil scheduledBumps').sort({ createdAt: -1 }).limit(50).lean();

        res.json({
            success: true,
            ads: ads.map((a) => ({
                _id: a._id,
                title: [a.brand, a.modelName].filter(Boolean).join(' ') || 'Elan',
                price: a.price,
                city: a.city,
                hasActiveCampaign: CAMPAIGN_ACTIVE(a, now)
            }))
        });
    } catch (error) { next(error); }
};

module.exports = { getCreditsOverview, activateService, getMyActiveAds };
