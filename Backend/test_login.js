// Dev/test skripti: real kredensiallar KODDA saxlanmır — .env-dən oxunur.
// İstifadə: TEST_LOGIN_EMAIL=... TEST_LOGIN_PASSWORD=... node Backend/test_login.js
async function testLogin() {
    const email = process.env.TEST_LOGIN_EMAIL;
    const password = process.env.TEST_LOGIN_PASSWORD;
    if (!email || !password) {
        console.error('TEST_LOGIN_EMAIL və TEST_LOGIN_PASSWORD mühit dəyişənləri tələb olunur.');
        process.exit(1);
    }
    try {
        const res = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        console.log(res.status, data);
    } catch (e) {
        console.error(e.message);
    }
}
testLogin();
