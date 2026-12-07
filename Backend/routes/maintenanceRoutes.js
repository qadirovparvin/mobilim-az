'use strict';

/**
 * MÜVƏQQƏTİ maintenance route — bir dəfəlik istifadəçi təmizliyi üçün.
 *
 * Nə üçün: canlı (Render) MongoDB-yə bu mühitdən birbaşa çıxış yoxdur.
 * Route yalnız ƏSAS ADMIN-in JWT-si + dəqiq təsdiq sözü ilə işləyir.
 *
 * TƏHLÜKƏSİZLİK:
 *  - `protect` + `adminOnly` (yalnız admin rolu)
 *  - əlavə olaraq yalnız `mobilim.az@gmail.com` istifadəçisinə icazə
 *  - body-də `{ "confirm": "DELETE_ALL_USERS" }` tələb olunur
 *  - əsas admin tapılmasa → heç nə silinmir (abort)
 *
 * İstifadədən dərhal sonra bu fayl və server.js-dəki mount SİLİNİR.
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const { protect, adminOnly } = require('../middlewares/authMiddleware');

const User = require('../models/User');
const Ad = require('../models/Ad');
const AdView = require('../models/AdView');
const Store = require('../models/Store');
const StorePreRegistration = require('../models/StorePreRegistration');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Question = require('../models/Question');
const Report = require('../models/Report');
const Review = require('../models/Review');
const Transaction = require('../models/Transaction');
const PaymentSession = require('../models/PaymentSession');
const CashOutRequest = require('../models/CashOutRequest');
const BoostIdempotency = require('../models/BoostIdempotency');
const AuditLog = require('../models/AuditLog');
const Otp = require('../models/Otp');

const KEEP_EMAIL = 'Mobilim.az@gmail.com';
const KEEP_EMAIL_LOWER = KEEP_EMAIL.toLowerCase();
const KEEP_EMAIL_RE = /^mobilim\.az@gmail\.com$/i;

router.post('/purge-users', protect, adminOnly, async (req, res) => {
    try {
        const actorEmail = String((req.user && req.user.email) || '').toLowerCase();
        if (actorEmail !== KEEP_EMAIL_LOWER) {
            return res.status(403).json({ success: false, message: 'Yalnız əsas admin bu əməliyyatı icra edə bilər' });
        }

        if (!req.body || req.body.confirm !== 'DELETE_ALL_USERS') {
            return res.status(400).json({ success: false, message: 'Təsdiq tələb olunur: {"confirm":"DELETE_ALL_USERS"}' });
        }

        const keepEmail = String(req.body.keepEmail || KEEP_EMAIL).trim().toLowerCase();
        if (keepEmail !== KEEP_EMAIL_LOWER) {
            return res.status(400).json({ success: false, message: 'keepEmail yalnız ' + KEEP_EMAIL + ' ola bilər' });
        }

        const admin = await User.findOne({ email: KEEP_EMAIL_RE }).select('_id email role status').lean();
        if (!admin) {
            return res.status(500).json({ success: false, message: 'Main admin not found, aborting to prevent total deletion' });
        }

        const adminId = admin._id;
        const totalUsers = await User.countDocuments();
        const toDelete = await User.countDocuments({ _id: { $ne: adminId } });

        if (toDelete === 0) {
            return res.json({
                success: true,
                message: 'Silinəcək istifadəçi yoxdur',
                keptAdmin: { id: String(adminId), email: admin.email },
                totalUsers
            });
        }

        const doomedUsers = await User.find({ _id: { $ne: adminId } })
            .select('_id email role status createdAt')
            .lean();
        const userIds = doomedUsers.map((u) => u._id);
        const userEmails = doomedUsers.map((u) => u.email).filter(Boolean);

        const doomedAdIds = await Ad.distinct('_id', { author: { $ne: adminId } });
        const doomedStoreIds = await Store.distinct('_id', { owner: { $ne: adminId } });

        const plan = [
            ['ads', Ad, { author: { $ne: adminId } }],
            ['adViews', AdView, { ad: { $in: doomedAdIds } }],
            ['stores', Store, { owner: { $ne: adminId } }],
            ['messages', Message, { $or: [{ sender: { $in: userIds } }, { recipient: { $in: userIds } }] }],
            ['notifications', Notification, { user: { $in: userIds } }],
            ['questions', Question, {
                $or: [
                    { sender: { $in: userIds } },
                    { customer: { $in: userIds } },
                    { product: { $in: doomedAdIds } },
                    { store: { $in: doomedStoreIds } }
                ]
            }],
            ['reports', Report, { $or: [{ reporter: { $in: userIds } }, { ad: { $in: doomedAdIds } }] }],
            ['reviews', Review, { $or: [{ author: { $in: userIds } }, { targetUser: { $in: userIds } }] }],
            ['transactions', Transaction, { user: { $in: userIds } }],
            ['paymentSessions', PaymentSession, { user: { $in: userIds } }],
            ['cashOutRequests', CashOutRequest, { user: { $in: userIds } }],
            ['boostIdempotency', BoostIdempotency, { user: { $in: userIds } }],
            ['storePreRegistrations', StorePreRegistration, { userId: { $in: userIds } }],
            ['auditLogs', AuditLog, { actor: { $in: userIds } }],
            ['otps', Otp, { identifier: { $in: userEmails } }],
            ['adViewsByViewerKey', AdView, { viewerKey: { $in: userIds.map((id) => `u:${id}`) } }]
        ];

        const results = {};
        for (const [label, Model, filter] of plan) {
            try {
                const r = await Model.deleteMany(filter);
                results[label] = r.deletedCount || 0;
            } catch (e) {
                results[label] = 'XƏTA: ' + e.message;
            }
        }

        const delRes = await User.deleteMany({ _id: { $ne: adminId } });
        results.users = delRes.deletedCount || 0;

        const remaining = await User.countDocuments();
        const keptAdmin = await User.findById(adminId).select('_id email role').lean();
        const keptByEmail = await User.countDocuments({ email: KEEP_EMAIL_RE });

        return res.json({
            success: true,
            message: `Deleted ${results.users} users, kept 1 admin: ${admin.email}`,
            results,
            remaining,
            keptAdmin: keptAdmin ? { id: String(keptAdmin._id), email: keptAdmin.email, role: keptAdmin.role } : null,
            verify: { remaining, keptByEmail, passed: remaining === 1 && Boolean(keptAdmin) && keptByEmail === 1 },
            deletedUsers: doomedUsers.map((u) => ({ id: String(u._id), email: u.email || null }))
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
