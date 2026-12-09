/**
 * Admin parol sÄ±fÄ±rlama endpoint testi (PUT /api/admin/users/:id/password)
 * Backend iÅŸlÉ™mÉ™li: node Backend/ensure_backend.js  (port 5000)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateAccessToken } = require('../utils/authSecurity');

const API = 'http://localhost:5000';
let adminId, targetId;

(async () => {
    await mongoose.connect(process.env.MONGODB_URI);

    // Admin + hedef test istifadÉ™Ã§ilÉ™ri
    const admin = await User.findOneAndUpdate(
        { email: 'admin_pwreset_test@example.com' },
        { name: 'PwReset Admin', role: 'admin', status: 'active', isVerified: true, password: 'AdminPass123!' },
        { upsert: true, new: true }
    );
    adminId = String(admin._id);

    const target = await User.findOneAndUpdate(
        { email: 'pwreset_target_test@example.com' },
        { name: 'PwReset Target', role: 'user', status: 'active', isVerified: true, password: 'OldPass123!' },
        { upsert: true, new: true }
    );
    targetId = String(target._id);

    const adminToken = generateAccessToken(admin);
    await mongoose.connection.close();

    let failed = 0;
    const check = (name, cond, extra = '') => {
        if (cond) console.log(`âœ“ ${name}`);
        else { failed++; console.log(`âŒ ${name} ${extra}`); }
    };

    // 1. Admin JWT olmadan â†’ 401
    let r = await fetch(`${API}/api/admin/users/${targetId}/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:3000' }, body: '{}'
    });
    check('auth olmadan â†’ 401/403', r.status === 401 || r.status === 403, `status=${r.status}`);

    // 2. Adi user token-i ilÉ™ â†’ 403
    await mongoose.connect(process.env.MONGODB_URI);
    const { generateAccessToken: gen } = require('../utils/authSecurity');
    const userToken = gen(await User.findById(targetId));
    await mongoose.connection.close();
    r = await fetch(`${API}/api/admin/users/${targetId}/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:3000', 'Authorization': `Bearer ${userToken}` }, body: '{}'
    });
    check('adi user â†’ 403', r.status === 403, `status=${r.status}`);

    // 3. Admin + boÅŸ body â†’ mÃ¼vÉ™qqÉ™ti parol generasiya olunur
    r = await fetch(`${API}/api/admin/users/${targetId}/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:3000', 'Authorization': `Bearer ${adminToken}` }, body: '{}'
    });
    const json = await r.json();
    check('admin â†’ 200', r.status === 200, `status=${r.status}`);
    check('mÃ¼vÉ™qqÉ™ti parol qaytarÄ±ldÄ±', typeof json.temporaryPassword === 'string' && json.temporaryPassword.length >= 10, JSON.stringify(json));
    const tempPassword = json.temporaryPassword;

    // 4. AuditLog yazÄ±ldÄ±
    await mongoose.connect(process.env.MONGODB_URI);
    const audit = await AuditLog.findOne({ target: targetId, action: 'user.password_reset' }).sort({ createdAt: -1 }).lean();
    check('AuditLog qeydi var', Boolean(audit));

    // 5. Yeni parol DB-dÉ™ dÃ¼zgÃ¼n hash-lÉ™nib + sessiyalar lÉ™ÄŸv olunub
    const bcrypt = require('bcryptjs');
    const fresh = await User.findById(targetId).select('+password tokenVersion refreshTokens');
    const match = await bcrypt.compare(tempPassword, fresh.password);
    check('yeni parol hash-i doÄŸrudur', match);
    check('sessiyalar lÉ™ÄŸv olundu (refreshTokens boÅŸ)', Array.isArray(fresh.refreshTokens) && fresh.refreshTokens.length === 0);
    await mongoose.connection.close();

    // 6. KÃ¶hnÉ™ parolla login â†’ uÄŸursuz, yeni parolla â†’ uÄŸurlu
    r = await fetch(`${API}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:3000' },
        body: JSON.stringify({ email: 'pwreset_target_test@example.com', password: 'OldPass123!' })
    });
    const oldLogin = await r.json();
    check('kÃ¶hnÉ™ parolla login UÄžURSUZ', r.status === 401, `status=${r.status} ${JSON.stringify(oldLogin).slice(0, 100)}`);

    r = await fetch(`${API}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Origin': 'http://localhost:3000' },
        body: JSON.stringify({ email: 'pwreset_target_test@example.com', password: tempPassword })
    });
    check('yeni (mÃ¼vÉ™qqÉ™ti) parolla login UÄžURLU', r.status === 200, `status=${r.status}`);

    console.log(failed === 0 ? '\nâœ… BÃ¼tÃ¼n parol sÄ±fÄ±rlama testlÉ™ri keÃ§di' : `\nâŒ ${failed} test uÄŸursuz`);
    process.exit(failed === 0 ? 0 : 1);
})().catch(e => { console.error('XÉ™ta:', e.message); process.exit(1); });

