/**
 * Admin şikayətlər axınının E2E testi (lokal backend + real API):
 *  1) istifadəçi qeydiyyat + şikayət göndər (POST /api/reports)
 *  2) Ad.reportCount artımı yoxlanır
 *  3) admin login → GET /api/admin/reports?status=pending → şikayət görünür
 *  4) GET /api/admin/stats → pendingReports badge dəyəri
 *  5) PATCH /api/reports/:id/review → dismissed
 *  6) təmizlik
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const sharp = require('sharp');

const BASE = 'http://localhost:5000';
const stamp = Date.now();

async function register() {
    const r = await fetch(BASE + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5500' },
        body: JSON.stringify({ name: 'ReportFlowTest', email: `report-flow-${stamp}@test.local`, password: 'Test!Passw0rd123' })
    });
    const d = await r.json();
    return d.accessToken || d.data?.accessToken || d.token;
}

async function adminLogin() {
    const r = await fetch(BASE + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5500' },
        body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
    });
    const d = await r.json();
    return d.accessToken || d.data?.accessToken || d.token;
}

(async () => {
    // 1) istifadəçi + şikayət
    const userToken = await register();
    console.log('1) istifadəçi qeydi:', userToken ? 'OK' : 'FAIL');

    // hədəf elan: aktiv olan ilk elan (müəllifi başqası olmalıdır)
    await mongoose.connect(process.env.MONGODB_URI);
    const c = mongoose.connection;
    const ad = await c.collection('ads').findOne({ status: 'active' });
    if (!ad) throw new Error('aktiv elan yoxdur');
    console.log('   hədəf elan:', ad._id.toString(), '| mövcud reportCount:', ad.reportCount || 0);

    const rep = await fetch(BASE + '/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + userToken, Origin: 'http://localhost:5500' },
        body: JSON.stringify({ adId: ad._id.toString(), reason: 'scam', description: 'Admin panel E2E test şikayəti' })
    });
    const repData = await rep.json().catch(() => ({}));
    console.log('2) POST /api/reports →', rep.status, repData.message || '');
    const reportId = repData.report ? String(repData.report._id) : null;

    const adAfter = await c.collection('ads').findOne({ _id: ad._id }, { projection: { reportCount: 1 } });
    const before = ad.reportCount || 0;
    const after = adAfter.reportCount || 0;
    console.log('   Ad.reportCount:', before, '→', after, after === before + 1 ? '✓' : '✗');

    // 3) admin: test istifadəçisini DB-də TAM admin et (email hash saxlanılır → ad ilə tapırıq)
    const testUser = await c.collection('users').findOne({ name: 'ReportFlowTest' }, { sort: { createdAt: -1 } });
    if (!testUser) throw new Error('test istifadəçisi DB-də tapılmadı');
    await c.collection('users').updateOne(
        { _id: testUser._id },
        { $set: { role: 'admin', status: 'active', isVerified: true, unverifiedExpiresAt: null } }
    );
    // artıq mövcud hesaba LOGIN (register dublikat 400 verərdi)
    const loginRes = await fetch(BASE + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5500' },
        body: JSON.stringify({ email: `report-flow-${stamp}@test.local`, password: 'Test!Passw0rd123' })
    });
    const loginData = await loginRes.json().catch(() => ({}));
    const adminToken = loginData.accessToken || loginData.data?.accessToken || loginData.token;
    console.log('3) admin login:', adminToken ? 'OK' : 'FAIL (' + loginRes.status + ' ' + (loginData.message || '') + ')');
    const listRes = await fetch(BASE + '/api/admin/reports?status=pending&limit=50', {
        headers: { Authorization: 'Bearer ' + adminToken, Origin: 'http://localhost:5500' }
    });
    const list = await listRes.json().catch(() => ({}));
    const found = (list.reports || []).find(x => String(x._id) === reportId);
    console.log('   GET /api/admin/reports?status=pending →', listRes.status,
        '| say:', (list.reports || []).length,
        found ? '✓ bizimki var (reason=' + found.reason + ', ad populated=' + Boolean(found.ad && found.ad._id) + ')' : '✗ ' + JSON.stringify(list).slice(0, 120));

    // 4) stats badge
    const statsRes = await fetch(BASE + '/api/admin/stats', {
        headers: { Authorization: 'Bearer ' + adminToken, Origin: 'http://localhost:5500' }
    });
    const stats = await statsRes.json().catch(() => ({}));
    console.log('4) stats.pendingReports =', stats.data?.pendingReports, '(', statsRes.status + ')',
        Number(stats.data?.pendingReports) >= 1 ? '✓' : '✗');

    // 5) rədd et
    const review = await fetch(BASE + `/api/reports/${reportId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + adminToken, Origin: 'http://localhost:5500' },
        body: JSON.stringify({ status: 'dismissed', action: 'dismiss', resolution: 'E2E test - rədd' })
    });
    const reviewData = await review.json().catch(() => ({}));
    console.log('5) PATCH review (dismiss) →', review.status, reviewData.status ? '(status=' + reviewData.status + ')' : reviewData.message || '');

    // 6) təmizlik
    await c.collection('reports').deleteOne({ _id: new mongoose.Types.ObjectId(reportId) });
    await c.collection('ads').updateOne({ _id: ad._id }, { $set: { reportCount: ad.reportCount || 0 } });
    await c.collection('users').deleteMany({ name: { $in: ['ReportFlowTest', 'ComplaintTest'] } });
    console.log('6) təmizlik OK');
    await mongoose.disconnect();
})().catch(e => { console.error('XƏTA:', e.message); process.exit(1); });
