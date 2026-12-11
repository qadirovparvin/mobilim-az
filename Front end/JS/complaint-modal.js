/**
 * Şikayət modalı — elan detail səhifələri üçün paylaşılan komponent.
 *
 * Mövcud bug: "Şikayət et" düyməsi birbaşa "qəbul edildi" toast-ı göstərir və
 * HEÇ NƏ göndərmirdi (saxta uğur). Bu fayl:
 *   1) səbəb seçimi (radio) + ətraflı mətn + Ləğv et / Göndər olan modal yaradır,
 *   2) "Göndər" basılanda real olaraq POST /api/reports çağırır (backend enum:
 *      scam | misleading | prohibited | duplicate | other),
 *   3) AZ / ENG / RUS dillərini dəstəkləyir (dil dəyişəndə açıq modal yenilənir).
 *
 * İstifadə: window.openComplaintModal({ adId }) — adId verilməyibsə URL ?id= götürülür.
 */
(function () {
    "use strict";

    // ── i18n ─────────────────────────────────────────────────────────────
    const CM_I18N = {
        AZ: {
            title: "Şikayət et",
            reasonLabel: "Səbəb seçin",
            scam: "Saxta elan",
            misleading: "Qiymət yanlış",
            prohibited: "Oğurluq mal",
            duplicate: "Spam",
            other: "Digər",
            descLabel: "Ətraflı məlumat (ixtiyari)",
            descPlaceholder: "Problemi bir az izah edin...",
            cancel: "Ləğv et",
            submit: "Göndər",
            submitting: "Göndərilir...",
            errReason: "Zəhmət olmasa səbəb seçin",
            success: "Şikayətiniz qəbul edildi. Moderatorlarımız yoxlayacaq.",
            loginRequired: "Şikayət göndərmək üçün hesaba daxil olun",
            errGeneric: "Şikayət göndərilmədi. Zəhmət olmasa yenidən cəhd edin."
        },
        ENG: {
            title: "Report listing",
            reasonLabel: "Select a reason",
            scam: "Fake listing",
            misleading: "Wrong price",
            prohibited: "Stolen goods",
            duplicate: "Spam",
            other: "Other",
            descLabel: "Details (optional)",
            descPlaceholder: "Briefly describe the problem...",
            cancel: "Cancel",
            submit: "Send",
            submitting: "Sending...",
            errReason: "Please select a reason",
            success: "Your report has been received. Our moderators will review it.",
            loginRequired: "Sign in to submit a report",
            errGeneric: "Report could not be sent. Please try again."
        },
        RUS: {
            title: "Пожаловаться",
            reasonLabel: "Выберите причину",
            scam: "Мошенничество",
            misleading: "Неверная цена",
            prohibited: "Краденый товар",
            duplicate: "Спам",
            other: "Другое",
            descLabel: "Подробности (необязательно)",
            descPlaceholder: "Кратко опишите проблему...",
            cancel: "Отмена",
            submit: "Отправить",
            submitting: "Отправка...",
            errReason: "Пожалуйста, выберите причину",
            success: "Ваша жалоба принята. Модераторы её рассмотрят.",
            loginRequired: "Войдите в аккаунт, чтобы отправить жалобу",
            errGeneric: "Не удалось отправить жалобу. Попробуйте снова."
        }
    };

    // Frontend səbəb açarı → backend enum (reportController.createReport)
    const REASONS = ["scam", "misleading", "prohibited", "duplicate", "other"];

    const currentLang = () => {
        let lang = (localStorage.getItem("lang") || "AZ").toUpperCase().trim();
        if (lang === "РУС" || lang === "RU") lang = "RUS";
        if (lang === "EN") lang = "ENG";
        return CM_I18N[lang] ? lang : "AZ";
    };
    const t = (key) => CM_I18N[currentLang()][key];

    const API_BASE = window.API_URL || window.API_BASE ||
        (["localhost", "127.0.0.1", ""].includes(window.location.hostname)
            ? "http://localhost:5000/api"
            : window.location.origin + "/api");

    const getToken = () => {
        if (typeof window.getToken === "function") {
            try { return window.getToken() || localStorage.getItem("token") || sessionStorage.getItem("token"); }
            catch { /* fallback aşağıda */ }
        }
        return localStorage.getItem("token") || sessionStorage.getItem("token");
    };

    // ── Toast (müstəqil — səhifənin öz showToast-ı global deyil) ─────────
    const showToast = (msg, type) => {
        let el = document.getElementById("cmToast");
        if (!el) {
            el = document.createElement("div");
            el.id = "cmToast";
            el.className = "cm-toast";
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add("show", type === "error" ? "cm-toast-error" : "cm-toast-success");
        clearTimeout(el._cmTimer);
        el._cmTimer = setTimeout(() => el.classList.remove("show", "cm-toast-error", "cm-toast-success"), 3200);
    };

    // ── Stil (bir dəfə inject olunur) ────────────────────────────────────
    const injectStyles = () => {
        if (document.getElementById("cmStyles")) return;
        const style = document.createElement("style");
        style.id = "cmStyles";
        style.textContent = `
            .cm-overlay {
                position: fixed; inset: 0; z-index: 99999;
                background: rgba(10, 10, 20, 0.6); backdrop-filter: blur(3px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
            }
            .cm-overlay[hidden] { display: none; }
            .cm-modal {
                width: 100%; max-width: 420px; max-height: 90vh; overflow-y: auto;
                background: var(--bg-secondary, #ffffff); color: var(--text-primary, #1f2430);
                border: 1px solid var(--border-color, #e2e6ee); border-radius: 16px;
                box-shadow: 0 24px 60px rgba(0,0,0,0.35);
                animation: cmPop 0.18s ease-out;
            }
            @keyframes cmPop { from { transform: scale(0.94); opacity: 0; } to { transform: scale(1); opacity: 1; } }
            .cm-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px 10px; }
            .cm-header h3 { margin: 0; font-size: 1.05rem; font-weight: 800; display: flex; align-items: center; gap: 8px; color: #e11d48; }
            .cm-close { background: none; border: none; font-size: 1.5rem; line-height: 1; cursor: pointer; color: inherit; opacity: 0.6; padding: 2px 6px; }
            .cm-close:hover { opacity: 1; }
            .cm-body { padding: 4px 18px 12px; }
            .cm-reason-label { font-size: 0.85rem; font-weight: 700; margin-bottom: 8px; display: block; }
            .cm-reasons { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; border-radius: 10px; }
            .cm-reasons.cm-error-shake { animation: cmShake 0.3s; outline: 2px solid #e11d48; }
            @keyframes cmShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
            .cm-reason { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px;
                border: 1px solid var(--border-color, #e2e6ee); cursor: pointer; font-size: 0.92rem;
                background: var(--input-bg, rgba(127,127,127,0.06)); transition: background 0.15s, border-color 0.15s; }
            .cm-reason:hover { border-color: #e11d48; }
            .cm-reason input[type="radio"] { accent-color: #e11d48; width: 16px; height: 16px; cursor: pointer; }
            .cm-reason input[type="radio"]:checked + span { font-weight: 700; }
            .cm-desc-label { font-size: 0.85rem; font-weight: 700; display: block; margin-bottom: 6px; }
            .cm-desc { width: 100%; box-sizing: border-box; resize: vertical; min-height: 70px;
                padding: 10px 12px; border-radius: 10px; font: inherit; font-size: 0.9rem;
                border: 1px solid var(--border-color, #e2e6ee);
                background: var(--input-bg, rgba(127,127,127,0.06)); color: inherit; }
            .cm-desc:focus { outline: none; border-color: #e11d48; }
            .cm-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 10px 18px 18px; }
            .cm-btn { padding: 9px 18px; border-radius: 10px; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; border: 1px solid transparent; }
            .cm-btn-cancel { background: transparent; color: inherit; border-color: var(--border-color, #c9ced8); }
            .cm-btn-cancel:hover { background: rgba(127,127,127,0.12); }
            .cm-btn-submit { background: linear-gradient(135deg, #e53935, #d32f2f); color: #fff; }
            .cm-btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
            .cm-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%) translateY(20px);
                z-index: 100000; padding: 12px 20px; border-radius: 12px; font: inherit; font-size: 0.92rem; font-weight: 600;
                color: #fff; opacity: 0; pointer-events: none; transition: opacity 0.25s, transform 0.25s; max-width: 90vw;
                background: #16a34a; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
            .cm-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
            .cm-toast.cm-toast-error { background: #dc2626; }
        `;
        document.head.appendChild(style);
    };

    // ── Modal DOM (bir dəfə qurulur, hər açılışda reset) ─────────────────
    let refs = null;

    const buildModal = () => {
        if (refs) return refs;
        injectStyles();

        const overlay = document.createElement("div");
        overlay.className = "cm-overlay";
        overlay.hidden = true;
        overlay.innerHTML = `
            <div class="cm-modal" role="dialog" aria-modal="true" aria-labelledby="cmTitle">
                <div class="cm-header">
                    <h3 id="cmTitle"><i class="fas fa-flag"></i> <span data-cm="title"></span></h3>
                    <button type="button" class="cm-close" data-cm="close" aria-label="&times;">&times;</button>
                </div>
                <div class="cm-body">
                    <span class="cm-reason-label" data-cm="reasonLabel"></span>
                    <div class="cm-reasons" data-cm="reasons"></div>
                    <label class="cm-desc-label" for="cmDesc" data-cm="descLabel"></label>
                    <textarea class="cm-desc" id="cmDesc" data-cm="desc" rows="3" maxlength="1000"></textarea>
                </div>
                <div class="cm-footer">
                    <button type="button" class="cm-btn cm-btn-cancel" data-cm="cancel"></button>
                    <button type="button" class="cm-btn cm-btn-submit" data-cm="submit"></button>
                </div>
            </div>`;
        document.body.appendChild(overlay);

        refs = {
            overlay,
            title: overlay.querySelector('[data-cm="title"]'),
            reasonLabel: overlay.querySelector('[data-cm="reasonLabel"]'),
            reasonsBox: overlay.querySelector('[data-cm="reasons"]'),
            desc: overlay.querySelector('[data-cm="desc"]'),
            descLabel: overlay.querySelector('[data-cm="descLabel"]'),
            cancelBtn: overlay.querySelector('[data-cm="cancel"]'),
            submitBtn: overlay.querySelector('[data-cm="submit"]'),
            closeBtn: overlay.querySelector('[data-cm="close"]')
        };

        buildReasonRadios();
        applyTexts();

        // ── hadisələr ──
        refs.closeBtn.addEventListener("click", close);
        refs.cancelBtn.addEventListener("click", close);
        overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
        document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) close(); });
        refs.submitBtn.addEventListener("click", onSubmit);
        refs.reasonsBox.addEventListener("change", () => refs.reasonsBox.classList.remove("cm-error-shake"));

        // Dil dəyişəndə açıq modalın mətnlərini yenilə
        document.addEventListener("mobilaz:languagechange", applyTexts);

        return refs;
    };

    const buildReasonRadios = () => {
        refs.reasonsBox.innerHTML = "";
        REASONS.forEach((value) => {
            const label = document.createElement("label");
            label.className = "cm-reason";
            const input = document.createElement("input");
            input.type = "radio";
            input.name = "cm-reason";
            input.value = value;
            const span = document.createElement("span");
            span.dataset.reason = value;
            label.appendChild(input);
            label.appendChild(span);
            refs.reasonsBox.appendChild(label);
        });
    };

    const applyTexts = () => {
        if (!refs) return;
        refs.title.textContent = t("title");
        refs.reasonLabel.textContent = t("reasonLabel");
        refs.descLabel.textContent = t("descLabel");
        refs.desc.placeholder = t("descPlaceholder");
        refs.cancelBtn.textContent = t("cancel");
        refs.submitBtn.textContent = t("submit");
        refs.reasonsBox.querySelectorAll("span[data-reason]").forEach((span) => {
            span.textContent = t(span.dataset.reason);
        });
    };

    const open = (options = {}) => {
        const r = buildModal();
        r.adId = options.adId
            || new URLSearchParams(window.location.search).get("id")
            || null;

        // formu sıfırla
        r.reasonsBox.querySelectorAll("input[type=radio]").forEach((i) => (i.checked = false));
        r.reasonsBox.classList.remove("cm-error-shake");
        r.desc.value = "";
        r.submitBtn.disabled = false;
        r.submitBtn.textContent = t("submit");

        applyTexts();
        r.overlay.hidden = false;
        document.body.style.overflow = "hidden";
    };

    const close = () => {
        if (!refs) return;
        refs.overlay.hidden = true;
        document.body.style.overflow = "";
    };

    // ── Göndərmə ─────────────────────────────────────────────────────────
    const onSubmit = async () => {
        const r = refs;
        const reasonInput = r.reasonsBox.querySelector("input[type=radio]:checked");

        if (!reasonInput) {
            r.reasonsBox.classList.remove("cm-error-shake");
            void r.reasonsBox.offsetWidth; // animasiya restart
            r.reasonsBox.classList.add("cm-error-shake");
            showToast(t("errReason"), "error");
            return;
        }

        if (!r.adId) {
            showToast(t("errGeneric"), "error");
            return;
        }

        const token = getToken();
        if (!token) {
            showToast(t("loginRequired"), "error");
            setTimeout(() => { window.location.href = "login.html"; }, 1500);
            return;
        }

        r.submitBtn.disabled = true;
        r.submitBtn.textContent = t("submitting");

        try {
            // silent:true → config.js interceptor-u iki dəfə toast atmır, xətanı özümüz göstəririk
            const res = await fetch(`${API_BASE}/reports`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                credentials: "include",
                body: JSON.stringify({
                    adId: r.adId,
                    reason: reasonInput.value,
                    description: r.desc.value.trim()
                }),
                silent: true
            });

            const data = await res.json().catch(() => ({}));

            if (res.status === 401) {
                showToast(t("loginRequired"), "error");
                setTimeout(() => { window.location.href = "login.html"; }, 1500);
                return;
            }
            if (!res.ok) {
                // backend mesajları: öz elanı / təkrar şikayət / elan tapılmadı
                showToast(data.message || t("errGeneric"), "error");
                return;
            }

            close();
            showToast(t("success"));
        } catch (err) {
            showToast(t("errGeneric"), "error");
        } finally {
            r.submitBtn.disabled = false;
            r.submitBtn.textContent = t("submit");
        }
    };

    // ── Public API ───────────────────────────────────────────────────────
    window.openComplaintModal = open;
})();
