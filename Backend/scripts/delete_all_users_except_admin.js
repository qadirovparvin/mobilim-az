'use strict';

/**
 * DESTRUKTİV skript: BÜTÜN istifadəçiləri silir, yalnız əsas admin qalır.
 *
 * Təhlükəsizlik qaydaları:
 *  - Yalnız `CONFIRM_DELETE_ALL_USERS=yes` olduqda işləyir.
 *  - Əsas admin tapılmasa → HEÇ NƏ silinmir (abort).
 *  - Admin `_id` ilə qorunur (email müqayisəsi case-insensitive, amma silmə _id ilə).
 *  - Silməzdən əvvəl email/id siyahısı temp fayla yazılır (şifrə YOX).
 *  - `DRY_RUN=yes` → yalnız planı göstərir, heç nə silmir.
 *
 * İstifadə:
 *   DRY_RUN=yes node scripts/delete_all_users_except_admin.js
 *   CONFIRM_DELETE_ALL_USERS=yes node scripts/delete_all_users_except_admin.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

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

const KEEP_EMAIL = 'Mobilim.az@gmail.com'.toLowerCase();
const KEEP_EMAIL_RE = /^mobilim\.az@gmail\.com$/i;
const CONFIRMED = process.env.CONFIRM_DELETE_ALL_USERS === 'yes';
const DRY_RUN = process.env.DRY_RUN === 'yes';

const log = (...args) => console.log(...args);
const fail = (msg) => {
    console.error('❌', msg);
    process.exitCode = 1;
};

async function main() {
    if (!process.env.MONGODB_URI) {
        return fail('MONGODB_URI təyin edilməyib.');
    }

    if (!CONFIRMED && !DRY_RUN) {
        console.error('❌ Təsdiq yoxdur. Heç nə silinmədi.');
        console.error('   Silmək üçün: CONFIRM_DELETE_ALL_USERS=yes node scripts/delete_all_users_except_admin.js');
        console.error('   Yalnız planı görmək üçün: DRY_RUN=yes node scripts/delete_all_users_except_admin.js');
        process.exitCode = 1;
        return;
    }

    await mongoose.connect(process.env.MONGODB_URI);
    log(`✅ MongoDB: ${mongoose.connection.host} / ${mongoose.connection.name}`);
    log(`   Rejim: ${DRY_RUN ? 'DRY RUN (heç nə silinmir)' : 'REAL DELETE'}`);

    // ── 1. Əsas admini tap (case-insensitive) ──────────────
    const admin = await User.findOne({ email: KEEP_EMAIL_RE }).select('_id email role status').lean();
    if (!admin) {
        return fail(`Main admin not found, aborting to prevent total deletion (${KEEP_EMAIL})`);
    }
    const adminId = admin._id;
    log(`🔒 Saxlanılacaq admin: ${admin.email} | id=${adminId} | role=${admin.role}`);

    // ── 2. Saylar ──────────────────────────────────────────
    const totalUsers = await User.countDocuments();
    const otherAdmins = await User.countDocuments({ _id: { $ne: adminId }, role: 'admin' });
    const toDelete = await User.countDocuments({ _id: { $ne: adminId } });

    log('──────────────────────────────');
    log(`Ümumi istifadəçi : ${totalUsers}`);
    log(`Silinəcək        : ${toDelete}`);
    log(`Saxlanılacaq     : 1`);
    if (otherAdmins > 0) {
        log(`⚠️  Digər adminlər də silinəcək: ${otherAdmins} (yalnız ${admin.email} qalır)`);
    }
    log('──────────────────────────────');

    if (toDelete === 0) {
        log('ℹ️  Silinəcək istifadəçi yoxdur. Heç nə edilmədi.');
        await mongoose.disconnect();
        return;
    }

    // ── 3. Backup (yalnız email/id/rol/status — ŞİFRƏ YOX) ─
    const doomedUsers = await User.find({ _id: { $ne: adminId } })
        .select('_id email role status createdAt')
        .lean();
    const userIds = doomedUsers.map((u) => u._id);
    const userEmails = doomedUsers.map((u) => u.email).filter(Boolean);

    const backupPath = path.join(os.tmpdir(), `users_backup_${Date.now()}.json`);
    fs.writeFileSync(
        backupPath,
        JSON.stringify(
            {
                createdAt: new Date().toISOString(),
                database: mongoose.connection.name,
                keptAdmin: { id: String(adminId), email: admin.email },
                deletedUsers: doomedUsers.map((u) => ({
                    id: String(u._id),
                    email: u.email || null,
                    role: u.role,
                    status: u.status,
                    createdAt: u.createdAt
                }))
            },
            null,
            2
        )
    );
    log(`💾 Backed up ${doomedUsers.length} users to ${backupPath}`);

    // ── 4. Əlaqəli məlumatların planı ──────────────────────
    const doomedAdIds = await Ad.distinct('_id', { author: { $ne: adminId } });
    const doomedStoreIds = await Store.distinct('_id', { owner: { $ne: adminId } });

    const plan = [
        ['users', User, { _id: { $ne: adminId } }],
        ['ads (admin-dən başqa)', Ad, { author: { $ne: adminId } }],
        ['adViews', AdView, { ad: { $in: doomedAdIds } }],
        ['stores (admin-dən başqa)', Store, { owner: { $ne: adminId } }],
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
        ['auditLogs (actor)', AuditLog, { actor: { $in: userIds } }],
        ['otps (email)', Otp, { identifier: { $in: userEmails } }],
        ['adViews (viewerKey)', AdView, { viewerKey: { $in: userIds.map((id) => `u:${id}`) } }]
    ];

    if (DRY_RUN) {
        log('🔎 DRY RUN — silinəcək sənəd sayları:');
        for (const [label, Model, filter] of plan) {
            log(`   - ${label}: ${await Model.countDocuments(filter)}`);
        }
        log('ℹ️  DRY RUN bitdi, heç nə silinmədi.');
        await mongoose.disconnect();
        return;
    }

    // ── 5. REAL DELETE (admin ən sonda silinir) ────────────
    const results = {};
    for (const [label, Model, filter] of plan) {
        if (label === 'users') continue; // istifadəçilər ən sonda
        const res = await Model.deleteMany(filter);
        results[label] = res.deletedCount || 0;
    }

    // ── 6. Admin istisna olmaqla BÜTÜN istifadəçilər ───────
    const delRes = await User.deleteMany({ _id: { $ne: adminId } });
    results.users = delRes.deletedCount || 0;

    // ── 7. Yoxlama ─────────────────────────────────────────
    const remaining = await User.countDocuments();
    const keptAdmin = await User.findById(adminId).select('_id email role').lean();
    const keptByEmail = await User.countDocuments({ email: KEEP_EMAIL_RE });

    log('──────────────────────────────');
    log('Silinmə nəticələri:');
    for (const [key, count] of Object.entries(results)) {
        log(`   - ${key}: ${count}`);
    }
    log(`✅ Deleted ${results.users} users, kept 1 admin: ${admin.email}`);
    log(`   Qalan istifadəçi sayı: ${remaining}`);
    log(`   Backup: ${backupPath}`);

    if (remaining !== 1 || !keptAdmin || keptByEmail !== 1) {
        return fail(`YOXLAMA UĞURSUZ! remaining=${remaining}, adminMövcuddur=${Boolean(keptAdmin)}, emailMatch=${keptByEmail}`);
    }

    if (!mongoose.Types.ObjectId(keptAdmin._id).equals(adminId)) {
        return fail('YOXLAMA UĞURSUZ! Saxlanılan admin id dəyişib.');
    }

    log('✅ Yoxlama keçdi: yalnız 1 istifadəçi qaldı və o, əsas admindir.');

    await mongoose.disconnect();
}

main().catch(async (err) => {
    console.error('❌ Xəta:', err.message);
    try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
    process.exitCode = 1;
});
