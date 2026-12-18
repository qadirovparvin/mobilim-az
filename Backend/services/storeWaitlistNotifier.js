/**
 * Mağaza açılışı ilkin qeydiyyatı üçün bildiriş xidməti.
 *
 * Bir müraciət daxil olduqda 3 kanal EYNİ ANDA işə salınır:
 *   1) EMAIL  — istifadəçiyə təsdiq məktubu + adminə yeni müraciət bildirişi
 *   2) SMS    — admin nömrəsinə qısa mesaj (sms.az / bulk SMS / Twilio)
 *   3) WHATSAPP — admin nömrəsinə WhatsApp mesajı (Twilio və ya Meta Cloud API)
 *
 * PULSUZ REJİM (0 xərc):
 *   - EMAIL həqiqi göndərilir (Gmail SMTP) — SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS.
 *   - SMS və WhatsApp provayder açarları YOXDURSA xəta atmır, kanal "simulated"
 *     (konfiqurasiya gözləyir) kimi işarələnir. Açarlar əlavə olunan kimi
 *     heç bir kod dəyişikliyi olmadan real göndərişə keçir.
 *   - Admin nömrəsi beynəlxalq formatda (+994...) deyilsə → "skipped".
 * Heç bir kanalın xətası əsas sorğunu pozmur — Promise.allSettled istifadə olunur.
 */
const axios = require('axios');
const sendEmail = require('../utils/sendEmail');
const logger = require('../utils/logger');

const ADMIN_EMAIL = process.env.STORE_WAITLIST_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'mobilim.az@gmail.com';
const ADMIN_PHONE = process.env.STORE_WAITLIST_ADMIN_PHONE || process.env.ADMIN_PHONE || '';

const SITE_URL = (process.env.FRONTEND_URL || 'https://mobilim.az').replace(/\/$/, '');

const isSmtpConfigured = () => Boolean(
    (process.env.SMTP_HOST || process.env.EMAIL_HOST) &&
    (process.env.SMTP_USER || process.env.EMAIL_USER) &&
    (process.env.SMTP_PASS || process.env.EMAIL_PASS)
);

// Beynəlxalq format (+994XXXXXXXXX və ya ümumi E.164) yoxlaması
const isValidInternationalPhone = (value) => /^\+\d{10,15}$/.test(String(value || ''));

// Yalnız beynəlxalq formatı qəbul edirik: "+994..." / "00994..." / "994..."
// "050..." kimi yerli format → boş qaytarılır və kanal "skipped" olur.
const normalizePhone = (value) => {
    const raw = String(value || '').replace(/[^\d+]/g, '');
    if (!raw) return '';
    let candidate = '';
    if (raw.startsWith('+')) candidate = raw;
    else if (raw.startsWith('00')) candidate = `+${raw.slice(2)}`;
    else if (raw.startsWith('994')) candidate = `+${raw}`;
    return isValidInternationalPhone(candidate) ? candidate : '';
};

const nowLabel = () => new Date().toLocaleString('az-AZ', { timeZone: 'Asia/Baku' });

// ── Email: istifadəçiyə təsdiq ────────────────────────────────────────────
const userEmailHtml = (email) => `
<!DOCTYPE html>
<html lang="az">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mobilim.az — Mağaza Açılışı</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #0f1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2937;">
    <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.25);">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 36px 28px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">Mobilim.az</h1>
            <p style="color: #e0e7ff; margin: 6px 0 0 0; font-size: 14.5px; font-weight: 500;">Rəsmi Mağazalar Vitrini</p>
        </div>
        <div style="padding: 32px 28px; color: #1f2937; line-height: 1.65;">
            <div style="text-align: center; margin-bottom: 24px;">
                <span style="display: inline-block; background: #f5f3ff; color: #6d28d9; padding: 6px 16px; border-radius: 20px; font-weight: 700; font-size: 13px; border: 1px solid #ddd6fe;">
                    ✓ MÜRACİƏTİNİZ QEYDƏ ALINDI
                </span>
            </div>
            <h2 style="font-size: 21px; font-weight: 700; color: #111827; margin: 0 0 14px 0; text-align: center;">
                Təşəkkür edirik! 🚀
            </h2>
            <p style="font-size: 15px; color: #4b5563; margin-bottom: 20px;">
                Salam,<br><br>
                <strong>Mobilim.az</strong> platformasında rəsmi mağaza açılışı üçün ilkin müraciətiniz qeydə alındı.
            </p>
            <div style="background: #f5f3ff; border: 1.5px solid #c4b5fd; border-radius: 12px; padding: 18px 20px; margin: 20px 0;">
                <p style="margin: 0; color: #5b21b6; font-size: 14.5px; font-weight: 700;">
                    📢 Mağazalar bölməmiz rəsmi istifadəyə verilən kimi:
                </p>
                <p style="margin: 8px 0 0 0; color: #4c1d95; font-size: 14px; line-height: 1.5;">
                    Fərdi rəsmi mağazanızı dərhal aktivləşdirmək və yaratmaq üçün birbaşa qeydiyyat linki ilk olaraq bu email ünvanınıza (<strong>${email}</strong>) göndəriləcək.
                </p>
            </div>
            <h3 style="font-size: 16px; font-weight: 700; color: #1f2937; margin: 22px 0 10px 0;">İlk Mağazalar üçün Üstünlüklər:</h3>
            <ul style="color: #4b5563; font-size: 14px; padding-left: 20px; margin: 0 0 24px 0; line-height: 1.6;">
                <li style="margin-bottom: 8px;"><strong>Xüsusi Açılış Güzəştləri:</strong> Açılış öncəsi ilkin qeydiyyatçılar üçün xüsusi endirimli və bonuslu tarif paketləri.</li>
                <li style="margin-bottom: 8px;"><strong>Təsdiqlənmiş Mağaza (Verified) Nişanı:</strong> Alıcı etibarını artıran rəsmi mavi təsdiq nişanı.</li>
                <li style="margin-bottom: 8px;"><strong>Prioritet Axtarış & Vitrin:</strong> VIP və PRO vitrinlərdə ilkin təşviqat üstünlüyü.</li>
            </ul>
            <div style="border-top: 1px solid #f3f4f6; padding-top: 20px; margin-top: 24px; font-size: 13.5px; color: #6b7280;">
                <p style="margin: 0 0 6px 0;">Suallarınız və ya korporativ təklifləriniz üçün bizimlə əlaqə saxlaya bilərsiniz:</p>
                <p style="margin: 0;">
                    📧 Email: <a href="mailto:info@mobilim.az" style="color: #6d28d9; font-weight: 600; text-decoration: none;">info@mobilim.az</a> | 📱 Tel: <strong>+994 70 363 88 08</strong>
                </p>
            </div>
        </div>
        <div style="background: #f9fafb; padding: 18px 24px; text-align: center; border-top: 1px solid #f3f4f6; font-size: 12px; color: #9ca3af;">
            © 2026 Mobilim.az — Bütün hüquqlar qorunur.<br>
            Bu bildiriş Mobilim.az saytında mağaza açılışı üçün qeydiyyatdan keçdiyiniz üçün göndərilmişdir.
        </div>
    </div>
</body>
</html>
`;

// ── Email: adminə yeni müraciət ───────────────────────────────────────────
const adminEmailHtml = ({ email, phone, ip }) => `
<!DOCTYPE html>
<html lang="az">
<head><meta charset="UTF-8"><title>Yeni mağaza müraciəti</title></head>
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;">
    <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
        <div style="background:#111827;padding:22px 26px;">
            <h1 style="margin:0;color:#fff;font-size:19px;">🏪 Yeni mağaza açılışı müraciəti</h1>
        </div>
        <div style="padding:24px 26px;font-size:15px;line-height:1.65;">
            <p style="margin:0 0 14px 0;">Mobilim.az saytında mağaza açılışı üçün yeni ilkin qeydiyyat daxil oldu.</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
                <tr>
                    <td style="padding:8px 0;color:#6b7280;width:110px;">Email:</td>
                    <td style="padding:8px 0;font-weight:700;">${email || '—'}</td>
                </tr>
                <tr>
                    <td style="padding:8px 0;color:#6b7280;">Telefon:</td>
                    <td style="padding:8px 0;font-weight:700;">${phone || '—'}</td>
                </tr>
                <tr>
                    <td style="padding:8px 0;color:#6b7280;">IP ünvan:</td>
                    <td style="padding:8px 0;">${ip || '—'}</td>
                </tr>
                <tr>
                    <td style="padding:8px 0;color:#6b7280;">Tarix:</td>
                    <td style="padding:8px 0;">${nowLabel()}</td>
                </tr>
            </table>
            <div style="margin-top:20px;">
                <a href="${SITE_URL}/admin.html" style="display:inline-block;background:#6c5bff;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:700;font-size:14px;">Admin panelə keç</a>
            </div>
        </div>
        <div style="background:#f9fafb;padding:14px 26px;border-top:1px solid #f3f4f6;font-size:12px;color:#9ca3af;">
            Bu bildiriş avtomatik göndərilib — Mobilim.az mağaza waitlist sistemi.
        </div>
    </div>
</body>
</html>
`;

const asResult = (status, detail = '', providerId = '') => ({
    status,
    detail,
    providerId,
    // sentAt yalnız həqiqətən göndərilən kanallar üçün
    sentAt: status === 'sent' ? new Date() : null
});

const sendUserConfirmationEmail = async (email) => {
    const response = await sendEmail({
        email,
        subject: 'Mobilim.az — Mağaza Açılışı üçün Müraciətiniz Qeydə Alındı! 🚀',
        html: userEmailHtml(email),
        message: `Salam! Mobilim.az platformasında rəsmi mağaza açılışı üçün ilkin müraciətiniz qeydə alındı. Mağazalar açılan kimi qeydiyyat linkiniz bu ünvana (${email}) göndəriləcək.`
    });
    if (response && response.simulated) {
        return asResult('simulated', 'Email konfiqurasiyası yoxdur — simulyasiya edildi');
    }
    return asResult('sent', 'Təsdiq emaili göndərildi', response && response.messageId ? String(response.messageId) : '');
};

const sendAdminNotificationEmail = async ({ email, ip }) => {
    const response = await sendEmail({
        email: ADMIN_EMAIL,
        subject: `🏪 Yeni mağaza müraciəti: ${email}`,
        html: adminEmailHtml({ email, ip }),
        message: `Yeni mağaza açılışı müraciəti: ${email} | IP: ${ip || '—'} | ${nowLabel()}`
    });
    if (response && response.simulated) {
        return asResult('simulated', `Admin emaili (${ADMIN_EMAIL}) — SMTP konfiqurasiyası yoxdur, simulyasiya edildi`);
    }
    return asResult('sent', `Admin emaili (${ADMIN_EMAIL}) göndərildi`, response && response.messageId ? String(response.messageId) : '');
};

// ── SMS nüvəsi: hər hansı nömrəyə (admin və ya istifadəçi) ────────────────
const isSmsConfigured = () => {
    const provider = String(
        process.env.SMS_PROVIDER || (process.env.TWILIO_ACCOUNT_SID ? 'twilio' : 'generic')
    ).toLowerCase();
    if (provider === 'twilio') {
        return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_SMS_FROM);
    }
    return Boolean(process.env.SMS_API_URL && process.env.SMS_API_KEY);
};

const sendSmsTo = async (phone, message) => {
    if (!phone) {
        return asResult('skipped', 'Telefon nömrəsi beynəlxalq formatda deyil (+994...) — SMS göndərilmədi');
    }
    if (!isSmsConfigured()) {
        return asResult('simulated', 'SMS konfiqurasiyası yoxdur — pulsuz rejimdə simulyasiya edildi');
    }

    const provider = String(
        process.env.SMS_PROVIDER || (process.env.TWILIO_ACCOUNT_SID ? 'twilio' : 'generic')
    ).toLowerCase();

    if (provider === 'twilio') {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        const from = process.env.TWILIO_SMS_FROM;
        const body = new URLSearchParams({ To: phone, From: from, Body: message });
        const response = await axios.post(
            `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
            body.toString(),
            {
                auth: { username: sid, password: token },
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 15000
            }
        );
        return asResult('sent', 'SMS Twilio ilə göndərildi', response.data && response.data.sid ? String(response.data.sid) : '');
    }

    // generic / sms.az uyğun adapter
    const apiUrl = process.env.SMS_API_URL;
    const apiKey = process.env.SMS_API_KEY;
    const response = await axios.post(
        apiUrl,
        {
            api_key: apiKey,
            apiKey,
            sender: process.env.SMS_SENDER || '',
            to: phone,
            phone,
            message,
            text: message
        },
        {
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 15000
        }
    );
    return asResult('sent', 'SMS provayderə göndərildi', response.data && (response.data.id || response.data.message_id) ? String(response.data.id || response.data.message_id) : '');
};

const sendAdminSms = async (message) => sendSmsTo(normalizePhone(ADMIN_PHONE), message);

// ── WhatsApp nüvəsi: hər hansı nömrəyə (admin və ya istifadəçi) ───────────
const isWhatsAppConfigured = () => {
    const provider = String(
        process.env.WHATSAPP_PROVIDER ||
        (process.env.TWILIO_WHATSAPP_FROM ? 'twilio' : (process.env.WHATSAPP_PHONE_NUMBER_ID ? 'meta' : 'none'))
    ).toLowerCase();
    if (provider === 'twilio') {
        return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
    }
    if (provider === 'meta') {
        return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);
    }
    return false;
};

const sendWhatsAppTo = async (phone, message) => {
    if (!phone) {
        return asResult('skipped', 'Telefon nömrəsi beynəlxalq formatda deyil (+994...) — WhatsApp göndərilmədi');
    }
    if (!isWhatsAppConfigured()) {
        return asResult('simulated', 'WhatsApp konfiqurasiyası yoxdur — pulsuz rejimdə simulyasiya edildi');
    }

    const provider = String(
        process.env.WHATSAPP_PROVIDER ||
        (process.env.TWILIO_WHATSAPP_FROM ? 'twilio' : (process.env.WHATSAPP_PHONE_NUMBER_ID ? 'meta' : 'none'))
    ).toLowerCase();

    if (provider === 'twilio') {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        const from = process.env.TWILIO_WHATSAPP_FROM;
        const fromNumber = from.startsWith('whatsapp:') ? from : `whatsapp:${from}`;
        const toNumber = `whatsapp:${phone}`;
        const body = new URLSearchParams({ To: toNumber, From: fromNumber, Body: message });
        const response = await axios.post(
            `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
            body.toString(),
            {
                auth: { username: sid, password: token },
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 15000
            }
        );
        return asResult('sent', 'WhatsApp mesajı Twilio ilə göndərildi', response.data && response.data.sid ? String(response.data.sid) : '');
    }

    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const version = process.env.WHATSAPP_API_VERSION || 'v21.0';
    const response = await axios.post(
        `https://graph.facebook.com/${version}/${encodeURIComponent(phoneNumberId)}/messages`,
        {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phone.replace(/^\+/, ''),
            type: 'text',
            text: { preview_url: false, body: message }
        },
        {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            timeout: 15000
        }
    );
    const id = response.data && response.data.messages && response.data.messages[0] && response.data.messages[0].id;
    return asResult('sent', 'WhatsApp mesajı Meta Cloud API ilə göndərildi', id ? String(id) : '');
};

const sendAdminWhatsApp = async (message) => sendWhatsAppTo(normalizePhone(ADMIN_PHONE), message);

const safeChannel = async (name, fn) => {
    try {
        return await fn();
    } catch (error) {
        const detail = error && error.response && error.response.data
            ? JSON.stringify(error.response.data).slice(0, 300)
            : (error && error.message ? error.message : 'Naməlum xəta');
        logger.error(`[store-waitlist] ${name} kanalı uğursuz oldu: ${detail}`);
        return asResult('failed', detail.slice(0, 300));
    }
};

/**
 * Bütün bildiriş kanallarını paralel işə salır.
 * İstifadəçi yalnız SEÇDİYİ kanallara bildiriş alır; admin həmişə xəbərdar edilir.
 * @param {{ email?: string, phone?: string, ip?: string, requestedChannels?: string[] }} params
 * @returns {Promise<{userEmail, userWhatsApp, userSms, adminEmail, adminSms, adminWhatsApp}>}
 */
const dispatchStoreWaitlistNotifications = async ({ email, phone, ip, requestedChannels = [] }) => {
    const requested = new Set(requestedChannels.map((c) => String(c).toLowerCase()));

    // SMTP açarları yoxdursa — AYDIN log (Render Env-də əskikliyi dərhal görünür)
    if (requested.has('email') && !isSmtpConfigured()) {
        console.warn('[store-waitlist] ⚠️ SMTP_HOST/SMTP_USER/SMTP_PASS tam deyil (Render Env-i yoxla) — email SIMULYASIYA olunacaq');
    }

    const userSmsText = 'Mobilim.az: Magaza acilisi qeydiyyatiniz alindi! Link aktiv olan kimi gonderilecek.';
    const userWaText = '👋 Mobilim.az\n\nMağaza açılışı qeydiyyatınız alındı! 🎉\nMağazalar aktiv olan kimi açılış linki və ilkin güzəştlər çatdırılacaq.\n\nTeşekkürler! 🚀';
    const smsText = `Mobilim.az: Yeni magaza qeydiyyati: ${email || phone || 'naməlum'}`;
    const waText = `🏪 Yeni mağaza müraciəti\nEmail: ${email || '—'}\nTelefon: ${phone || '—'}\nKanallar: ${[...requested].join(', ') || '—'}\nIP: ${ip || '—'}\nTarix: ${nowLabel()}`;

    const notRequested = (label) => asResult('skipped', `${label} kanalı seçilməyib`);

    const [userEmail, userWhatsApp, userSms, adminEmail, adminSms, adminWhatsApp] = await Promise.all([
        requested.has('email') && email
            ? safeChannel('userEmail', () => sendUserConfirmationEmail(email))
            : Promise.resolve(notRequested('Email')),
        requested.has('whatsapp') && phone
            ? safeChannel('userWhatsApp', () => sendWhatsAppTo(phone, userWaText))
            : Promise.resolve(notRequested('WhatsApp')),
        requested.has('sms') && phone
            ? safeChannel('userSms', () => sendSmsTo(phone, userSmsText))
            : Promise.resolve(notRequested('SMS')),
        safeChannel('adminEmail', () => sendAdminNotificationEmail({ email, phone, ip })),
        safeChannel('adminSms', () => sendAdminSms(smsText)),
        safeChannel('adminWhatsApp', () => sendAdminWhatsApp(waText))
    ]);

    return { userEmail, userWhatsApp, userSms, adminEmail, adminSms, adminWhatsApp };
};

module.exports = {
    dispatchStoreWaitlistNotifications,
    isSmtpConfigured,
    isSmsConfigured,
    isWhatsAppConfigured,
    ADMIN_EMAIL,
    ADMIN_PHONE
};
