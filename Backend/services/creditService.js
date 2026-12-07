/**
 * Kredit xidməti — balans, xərcləmə, paket kreditləri, yeniləmə carryover.
 *
 * Qaydalar:
 *   - Xərcləmə ƏVVƏL subscriptionCredits (30 gün yanır), sonra permanentCredits.
 *   - Paket yenilənəndə istifadə olunmamış abunəlik kreditinin 30%-i (maks 10)
 *     növbəti perioda keçir; paket yenilənməzsə onlar yanır (expiryChecker).
 *   - İlk Mini alımında 1 əlavə Flash Boost (1 kredit) hədiyyə olaraq daimi balansa düşür.
 */
const crypto = require('crypto');
const User = require('../models/User');
const CreditHistory = require('../models/CreditHistory');
const logger = require('../utils/logger');
const { RENEWAL_CARRYOVER_PERCENT, RENEWAL_CARRYOVER_MAX, EXPIRY_TRANSFER_PERCENT, EXPIRY_TRANSFER_MAX, PACKAGE_CREDITS } = require('../config/creditServices');
const { acquireJobLock, releaseJobLock } = require('../utils/jobLock');

// ── Balans xülasəsi ──────────────────────────────────────────────────────
const getCreditSummary = (user) => {
    const subscription = Number(user.subscriptionCredits || 0);
    const permanent = Number(user.permanentCredits || 0);
    const expiresAt = user.subscriptionCreditsExpireAt || null;
    let daysLeft = 0;
    if (expiresAt) {
        daysLeft = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000));
    }
    return { subscription, subscriptionExpiresAt: expiresAt, daysLeft, permanent, total: subscription + permanent };
};

// ── Xərcləmə: əvvəl subscription, sonra permanent (atomik) ───────────────
// ── Kredit hərəkəti audit logu — əsas axını HEÇ VAXT pozmur ────────────
const logCreditChange = async (entry) => {
    try {
        await CreditHistory.create({
            user: entry.userId,
            type: entry.type,
            amount: entry.amount,
            cost: entry.cost || 0,
            subscriptionDelta: entry.subscriptionDelta || 0,
            permanentDelta: entry.permanentDelta || 0,
            before: entry.before || { subscriptionCredits: 0, permanentCredits: 0 },
            after: entry.after || { subscriptionCredits: 0, permanentCredits: 0 },
            ad: entry.ad || null,
            serviceKey: entry.serviceKey || null,
            description: String(entry.description || '').slice(0, 300),
            source: String(entry.source || '').slice(0, 60)
        });
    } catch (err) {
        // Audit log uğursuzluğu biznes əməliyyatını ləğv ETMİR
        logger.warn('[creditService] CreditHistory yazıla bilmədi:', err.message);
    }
};

const consumeCredits = async (userId, cost, description = '', meta = {}) => {
    const amount = Math.max(1, Math.round(Number(cost) || 0));
    const user = await User.findById(userId).select('subscriptionCredits permanentCredits');
    if (!user) return null;

    const sub = Number(user.subscriptionCredits || 0);
    const perm = Number(user.permanentCredits || 0);

    if (sub >= amount) {
        const updated = await User.findOneAndUpdate(
            { _id: userId, subscriptionCredits: { $gte: amount } },
            { $inc: { subscriptionCredits: -amount } },
            { new: true }
        ).select('subscriptionCredits permanentCredits');
        if (updated) {
            await logCreditChange({
                userId,
                type: 'deduction',
                amount: -amount,
                cost: amount,
                subscriptionDelta: -amount,
                permanentDelta: 0,
                before: { subscriptionCredits: sub, permanentCredits: perm },
                after: { subscriptionCredits: updated.subscriptionCredits, permanentCredits: updated.permanentCredits },
                ad: meta.ad || null,
                serviceKey: meta.serviceKey || null,
                description,
                source: 'consumeCredits'
            });
            return { used: { subscription: amount, permanent: 0 }, user: updated };
        }
    }

    if (sub + perm < amount) return null;

    const fromPermanent = amount - sub;
    const updated = await User.findOneAndUpdate(
        { _id: userId, $expr: { $and: [
            { $gte: [{ $ifNull: ['$subscriptionCredits', 0] }, sub] },
            { $gte: [{ $add: [{ $ifNull: ['$subscriptionCredits', 0] }, { $ifNull: ['$permanentCredits', 0] }] }, amount] }
        ] } },
        {
            $set: { subscriptionCredits: 0 },
            $inc: { permanentCredits: -fromPermanent }
        },
        { new: true }
    ).select('subscriptionCredits permanentCredits');

    if (updated) {
        await logCreditChange({
            userId,
            type: 'deduction',
            amount: -amount,
            cost: amount,
            subscriptionDelta: -sub,
            permanentDelta: -fromPermanent,
            before: { subscriptionCredits: sub, permanentCredits: perm },
            after: { subscriptionCredits: updated.subscriptionCredits, permanentCredits: updated.permanentCredits },
            ad: meta.ad || null,
            serviceKey: meta.serviceKey || null,
            description,
            source: 'consumeCredits'
        });
    }

    return updated
        ? { used: { subscription: sub, permanent: fromPermanent }, user: updated }
        : null;
};

// ── Paket kreditlərinin tətbiqi (yeniləmə carryover + ilk Mini bonusu) ───
const planPackageCredits = (user, packageCode, creditsToAward, expiresAt) => {
    const now = new Date();
    const sameOrAnyActive = user.activePackage && user.activePackage !== 'none'
        && user.packageExpiresAt && new Date(user.packageExpiresAt) > now;
    const sub = Number(user.subscriptionCredits || 0);

    // Yeniləmə: istifadə olunmamış abunəlik kreditinin 30%-i (maks 10) keçir
    const carryover = sameOrAnyActive && sub > 0
        ? Math.min(Math.floor(sub * RENEWAL_CARRYOVER_PERCENT), RENEWAL_CARRYOVER_MAX)
        : 0;

    const subscriptionCredits = Number(creditsToAward || PACKAGE_CREDITS[packageCode] || 0) + carryover;

    // İlk Mini bonusu: +1 daimi kredit (hədiyyə Flash Boost)
    const miniBonus = (packageCode === 'MINI' && !user.miniBonusGranted) ? 1 : 0;
    const permanentCredits = Number(user.permanentCredits || 0) + miniBonus;

    return { subscriptionCredits, carryover, miniBonus, permanentCredits, expiresAt: expiresAt || null };
};

// Paket kreditlərinin TƏK ATOMİK əməliyyatla tətbiqi (MongoDB pipeline update).
// Carryover və Mini bonusu birbaşa DB-dəki cari dəyərdən hesablanır —
// paralel sorğularda lost-update / iki dəfə bonus riski yoxdur.
const applyPackageCredits = async (userId, { packageCode, creditsToAward, expiresAt, session } = {}) => {
    const now = new Date();
    const award = Number(creditsToAward || PACKAGE_CREDITS[packageCode] || 0);
    const isMini = packageCode === 'MINI';

    const pipeline = [
        { $set: {
            __sub: { $ifNull: ['$subscriptionCredits', 0] },
            __perm: { $ifNull: ['$permanentCredits', 0] },
            __active: { $ifNull: ['$activePackage', 'none'] },
            __pkgExp: { $ifNull: ['$packageExpiresAt', null] },
            __mini: { $ifNull: ['$miniBonusGranted', false] }
        } },
        { $set: {
            // Yeniləmə carryover: aktiv paket + istifadə olunmamış sub kredit
            __carryover: {
                $cond: [
                    { $and: [
                        { $gt: ['$__sub', 0] },
                        { $ne: ['$__active', 'none'] },
                        { $gt: ['$__pkgExp', now] }
                    ] },
                    { $min: [{ $floor: { $multiply: ['$__sub', RENEWAL_CARRYOVER_PERCENT] } }, RENEWAL_CARRYOVER_MAX] },
                    0
                ]
            },
            // İlk Mini bonusu: yalnız 1 dəfə (miniBonusGranted bayrağı ilə)
            __miniEligible: {
                $cond: [{ $and: [isMini, { $ne: ['$__mini', true] }] }, 1, 0]
            }
        } },
        { $set: {
            subscriptionCredits: { $add: [award, '$__carryover'] },
            subscriptionCreditsExpireAt: expiresAt || null,
            permanentCredits: { $add: ['$__perm', '$__miniEligible'] },
            miniBonusGranted: { $cond: [{ $eq: ['$__miniEligible', 1] }, true, '$__mini'] },
            __sub: '$$REMOVE',
            __perm: '$$REMOVE',
            __active: '$$REMOVE',
            __pkgExp: '$$REMOVE',
            __mini: '$$REMOVE',
            __carryover: '$$REMOVE',
            __miniEligible: '$$REMOVE'
        } }
    ];

    const opts = {
        new: true,
        updatePipeline: true, // mongoose 9: pipeline update üçün tələb olunur
        projection: 'subscriptionCredits permanentCredits subscriptionCreditsExpireAt miniBonusGranted activePackage packageExpiresAt'
    };
    if (session) opts.session = session;

    // Log/plan üçün "əvvəlki" vəziyyət (yalnız hesabat məqsədlidir —
    // balansın düzgünlüyü atomic pipeline ilə təmin olunur)
    const prior = await User.findById(userId)
        .select('subscriptionCredits permanentCredits miniBonusGranted')
        .lean();

    const updated = await User.findOneAndUpdate({ _id: userId }, pipeline, opts);
    if (!updated) return null;

    const miniDelta = (isMini && !(prior && prior.miniBonusGranted)) ? 1 : 0;
    const carryoverGranted = Math.max(0, Number(updated.subscriptionCredits || 0) - award);
    const subBefore = Math.max(0, Number(prior ? prior.subscriptionCredits : 0));
    const permBefore = Math.max(0, Number(prior ? prior.permanentCredits : 0));

    await logCreditChange({
        userId,
        type: 'addition',
        amount: award + carryoverGranted + miniDelta,
        cost: 0,
        subscriptionDelta: award + carryoverGranted,
        permanentDelta: miniDelta,
        before: { subscriptionCredits: subBefore, permanentCredits: permBefore },
        after: { subscriptionCredits: updated.subscriptionCredits, permanentCredits: updated.permanentCredits },
        description: `${packageCode} paket kreditləri (+${carryoverGranted} carryover)`,
        source: 'package_purchase'
    });

    return {
        subscriptionCredits: updated.subscriptionCredits,
        permanentCredits: updated.permanentCredits,
        carryover: carryoverGranted,
        miniBonus: miniDelta,
        expiresAt: expiresAt || null
    };
};

// ── Müddəti bitən abunəlik kreditləri: 30% (maks 5) YANMIR → daimi balansa keçir ──
const burnExpiredSubscriptionCredits = async () => {
    const now = new Date();
    // Yalnız krediti >0 olanlar (İKİNCİ dəfə işləsə də təkrar keçirməsin deyə
    // subscriptionCredits > 0 şərti qorunur — artıq keçirilənlərdə sub=0 olur)
    const users = await User.find({
        subscriptionCreditsExpireAt: { $ne: null, $lte: now },
        subscriptionCredits: { $gt: 0 }
    }).select('_id subscriptionCredits permanentCredits');

    let transferred = 0;
    let count = 0;
    for (const u of users) {
        // ATOMİK: transfer məbləği DB-dəki CARİ sub dəyərindən hesablanır (pipeline),
        // paralel consumeCredits ilə lost-update riski yoxdur. Şərt yenidən yoxlanılır.
        const pipeline = [
            { $set: {
                __sub: { $ifNull: ['$subscriptionCredits', 0] },
                __perm: { $ifNull: ['$permanentCredits', 0] }
            } },
            { $set: {
                __transfer: {
                    $min: [
                        { $floor: { $multiply: ['$__sub', EXPIRY_TRANSFER_PERCENT] } },
                        EXPIRY_TRANSFER_MAX
                    ]
                }
            } },
            { $set: {
                permanentCredits: { $add: ['$__perm', '$__transfer'] },
                subscriptionCredits: 0,
                subscriptionCreditsExpireAt: null,
                __sub: '$$REMOVE',
                __perm: '$$REMOVE',
                __transfer: '$$REMOVE'
            } }
        ];

        const updated = await User.findOneAndUpdate(
            {
                _id: u._id,
                subscriptionCreditsExpireAt: { $ne: null, $lte: now },
                subscriptionCredits: { $gt: 0 }
            },
            pipeline,
            { new: true, updatePipeline: true, projection: 'subscriptionCredits permanentCredits' }
        );

        if (updated) {
            const before = { subscriptionCredits: u.subscriptionCredits || 0, permanentCredits: u.permanentCredits || 0 };
            await logCreditChange({
                userId: u._id,
                type: 'rollover',
                amount: updated.permanentCredits - before.permanentCredits,
                cost: 0,
                subscriptionDelta: -(before.subscriptionCredits - (updated.subscriptionCredits || 0)),
                permanentDelta: updated.permanentCredits - before.permanentCredits,
                before,
                after: { subscriptionCredits: updated.subscriptionCredits || 0, permanentCredits: updated.permanentCredits || 0 },
                description: 'Müddəti bitən abunəlik kreditinin bir hissəsi daimi balansa keçirildi',
                source: 'expiry_transfer'
            });
            transferred += updated.permanentCredits - before.permanentCredits;
            count += 1;
        }
    }
    return { transferred, users: count };
};

// ── Köhnə adCredits → daimi kredit miqrasiyası (bir dəfə, JobLock ilə) ───
const MIGRATION_NAME = 'migration:legacy-ad-credits-v1';

const migrateLegacyAdCredits = async () => {
    const lock = await acquireJobLock(MIGRATION_NAME, 10 * 60 * 1000);
    if (!lock) return { skipped: true, reason: 'locked' };
    try {
        const users = await User.find({ adCredits: { $gt: 0 } }).select('_id adCredits permanentCredits');
        let migrated = 0;
        for (const u of users) {
            await User.updateOne(
                { _id: u._id, adCredits: u.adCredits },
                {
                    $inc: { permanentCredits: u.adCredits },
                    $set: { adCredits: 0 }
                }
            );
            migrated += 1;
        }
        return { skipped: false, migrated };
    } finally {
        await releaseJobLock(MIGRATION_NAME);
    }
};

// ── AI optimal saat: növbəti 20:00–22:00 aralığı (Bakı vaxtı) ─────────────
const nextSmartBoostTime = (from = new Date()) => {
    const t = new Date(from.getTime() + 4 * 60 * 60 * 1000); // Bakı = UTC+4
    t.setUTCHours(16, 0, 0, 0); // 20:00 Bakı = 16:00 UTC
    if (t.getTime() <= from.getTime()) t.setUTCDate(t.getUTCDate() + 1);
    return t;
};

module.exports = {
    getCreditSummary,
    consumeCredits,
    planPackageCredits,
    applyPackageCredits,
    burnExpiredSubscriptionCredits,
    migrateLegacyAdCredits,
    nextSmartBoostTime,
    logCreditChange
};
