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
const consumeCredits = async (userId, cost, description = '') => {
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

const applyPackageCredits = async (user, { packageCode, creditsToAward, expiresAt }) => {
    const plan = planPackageCredits(user, packageCode, creditsToAward, expiresAt);
    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                subscriptionCredits: plan.subscriptionCredits,
                subscriptionCreditsExpireAt: plan.expiresAt,
                permanentCredits: plan.permanentCredits,
                miniBonusGranted: user.miniBonusGranted || plan.miniBonus > 0
            }
        }
    );
    return plan;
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
        const sub = Number(u.subscriptionCredits || 0);
        const transfer = Math.min(Math.floor(sub * EXPIRY_TRANSFER_PERCENT), EXPIRY_TRANSFER_MAX);
        const res = await User.updateOne(
            { _id: u._id },
            {
                $inc: { permanentCredits: transfer },
                $set: { subscriptionCredits: 0, subscriptionCreditsExpireAt: null }
            }
        );
        if (res.modifiedCount || res.matchedCount) {
            transferred += transfer;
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
    nextSmartBoostTime
};
