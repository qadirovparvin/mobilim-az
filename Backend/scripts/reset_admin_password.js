'use strict';

/**
 * Admin şifrəsini ƏL İLƏ dəyişmək üçün skript.
 *
 * Nə üçün lazımdır: `server.js` artıq restart-da admin şifrəsini env-dən
 * yenidən yazmır (seed yalnız istifadəçi yoxdursa işləyir). Ona görə şifrə
 * itirildikdə və ya env ilə sinxronlaşdırmaq lazım olduqda bu skript işlədilir.
 *
 * İstifadə (PowerShell):
 *   cd Backend
 *   $env:NEW_ADMIN_PASSWORD="YeniGucluSifre!123"
 *   node scripts/reset_admin_password.js
 *
 * və ya birbaşa arqumentlə:
 *   node scripts/reset_admin_password.js "YeniGucluSifre!123"
 *
 * Email seçimi (default: mobilim.az@gmail.com):
 *   set ADMIN_EMAIL=...   (və ya --email=... arqumenti)
 *
 * Təhlükəsizlik:
 *  - Şifrə heç vaxt ekrana/loqa yazılmır.
 *  - Parol gücü yoxlanılır (min 10 simvol, böyük/kiçik hərf, rəqəm, xüsusi simvol).
 *  - Yalnız MÖVCUD istifadəçinin şifrəsi dəyişir; yeni istifadəçi yaradılmır.
 *  - Hesab kilidi (loginAttempts/lockUntil) sıfırlanır, bütün refresh tokenlər ləğv olunur.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const connectDB = require('../config/db');
const { validatePasswordStrength } = require('../utils/authSecurity');

const BCRYPT_ROUNDS = 12;

function parseArgs(argv) {
    const out = { password: null, email: null };
    for (const arg of argv) {
        if (arg.startsWith('--email=')) out.email = arg.slice('--email='.length);
        else if (arg.startsWith('--password=')) out.password = arg.slice('--password='.length);
        else if (!arg.startsWith('--') && !out.password) out.password = arg;
    }
    return out;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const email = String(args.email || process.env.ADMIN_EMAIL || 'mobilim.az@gmail.com').trim().toLowerCase();
    const password = args.password || process.env.NEW_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;

    if (!password) {
        console.error('❌ Şifrə verilməyib.');
        console.error('   Variant 1: NEW_ADMIN_PASSWORD="YeniGucluSifre!123" node scripts/reset_admin_password.js');
        console.error('   Variant 2: node scripts/reset_admin_password.js "YeniGucluSifre!123"');
        process.exitCode = 1;
        return;
    }

    const strengthErrors = validatePasswordStrength(password);
    if (strengthErrors.length > 0) {
        console.error('❌ Şifrə tələblərə cavab vermir:');
        strengthErrors.forEach((e) => console.error('   - ' + e));
        process.exitCode = 1;
        return;
    }

    await connectDB();

    const user = await User.findOne({ email });
    if (!user) {
        console.error(`❌ İstifadəçi tapılmadı: ${email}. Heç nə dəyişdirilmədi.`);
        await mongoose.disconnect();
        process.exitCode = 1;
        return;
    }

    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    user.password = await bcrypt.hash(password, salt);
    user.loginAttempts = 0;
    user.lockUntil = null;
    user.refreshTokens = [];
    await user.save();

    console.log('✅ Admin şifrəsi yeniləndi');
    console.log(`   Email : ${user.email}`);
    console.log(`   Rol   : ${user.role} | Status: ${user.status}`);
    console.log('   Hesab kilidi sıfırlandı, bütün sessiyalar ləğv edildi.');
    console.log('   ℹ️ Şifrə təhlükəsizlik üçün göstərilmir.');

    await mongoose.disconnect();
}

main().catch(async (err) => {
    console.error('❌ Xəta:', err.message);
    try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
    process.exitCode = 1;
});
