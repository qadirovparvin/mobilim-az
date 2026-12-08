const resolveCabinetApi = () => window.API_URL || window.API_BASE || (typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.origin ? `${window.location.origin}/api` : 'http://localhost:5000/api');
let API_BASE = resolveCabinetApi();
let userReferralBumps = 0;
let userReferralVips = 0;
let currentReferralLink = '';
// Referal link bazası: sayt mobilim.az domenində işlədikdə kanonik domen istifadə olunur;
// digər mühitlərdə (onrender / lokal test) real işləyən ünvan saxlanılır.
const REFERRAL_CANONICAL_BASE = 'https://mobilim.az';
function getReferralBaseUrl() {
    try {
        const host = (window.location && window.location.hostname) || '';
        if (host === 'mobilim.az' || host === 'www.mobilim.az') return REFERRAL_CANONICAL_BASE;
        return (window.location && window.location.origin) || REFERRAL_CANONICAL_BASE;
    } catch (_) {
        return REFERRAL_CANONICAL_BASE;
    }
}
// Yeni referal kodunu UI-a yazır və kopyalamaq üçün yaddaşda saxlayır
function setReferralLink(code) {
    currentReferralLink = code ? `${getReferralBaseUrl()}/ref/${code}` : '';
    const input = document.getElementById('referralLink');
    if (input) input.value = currentReferralLink;
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof setupPhoneInputMask === 'function') {
        setupPhoneInputMask('profilePhone');
    }
    const CABINET_TRANSLATIONS = {
        AZ: {
            userFallback: 'istifadəçi',
            roleAdmin: 'Admin Hesab',
            roleVip: 'VIP Hesab',
            rolePro: 'PRO Hesab',
            roleStandard: 'Standart Hesab',
            adminSwitch: 'Adminliyə keç',
            adminPanel: 'Admin paneli',
            dashboardWelcome: 'Xoş gəldiniz, {{name}}. Bugünkü statistikanızla tanış olun.',
            statusActive: 'Aktiv',
            statusPending: 'Yoxlanılır',
            statusRejected: 'Rədd edildi',
            statusArchived: 'Arxivdə',
            statusSold: 'Satılıb',
            noAds: 'Hələ sizin elanınız yoxdur.',
            loadingAds: 'Elanlar yüklənir...',
            adsLoadError: 'Elanlar yüklənmədi.',
            walletRedirect: 'Ödəniş sisteminə yönləndirilir...',
            profileSaved: 'Profil məlumatları yadda saxlanıldı!',
            nameRequired: 'Ad boş ola bilməz.',
            currentPasswordRequired: 'Cari şifrəni daxil edin.',
            passwordMin: 'Şifrə ən azı 6 simvol olmalıdır.',
            securitySaved: 'Təhlükəsizlik tənzimləmələri yadda saxlanıldı!',
            privacySaved: 'Məxfilik tənzimləmələri yadda saxlanıldı!',
            deleteAdConfirm: 'Bu elanı silmək istədiyinizdən əminsiniz?',
            adDeleted: 'Elan silindi.',
            freezeConfirm: 'Hesabınızı dondurmaq istədiyinizdən əminsiniz? Bütün aktiv elanlarınız gizlədiləcək.',
            accountFrozen: 'Hesabınız donduruldu. Sistemdən çıxış edilir...',
            deleteConfirmOne: 'XƏBƏRDARLIQ: Hesabınız və bütün məlumatlarınız həmişəlik silinəcək. Davam etmək istəyirsiniz?',
            deleteConfirmTwo: 'Son təsdiq: Bu əməliyyat GERİ QAYTARILA BİLMƏZ. Silmək istəyirsiniz?',
            accountDeleted: 'Hesabınız silindi. Yönləndirilirsiniz...',
            promoNotReady: 'Elan tanıtımı hissəsi hələ backend-ə qoşulmayıb.',
            copySuccess: 'Link kopyalandı!'
        },
        ENG: {
            userFallback: 'user',
            roleAdmin: 'Admin Account',
            roleVip: 'VIP Account',
            rolePro: 'PRO Account',
            roleStandard: 'Standard Account',
            adminSwitch: 'Switch to Admin',
            adminPanel: 'Admin Panel',
            dashboardWelcome: 'Welcome, {{name}}. Review your stats for today.',
            statusActive: 'Active',
            statusPending: 'Pending Review',
            statusRejected: 'Rejected',
            statusArchived: 'Archived',
            statusSold: 'Sold',
            noAds: 'You do not have any ads yet.',
            loadingAds: 'Loading ads...',
            adsLoadError: 'Ads could not be loaded.',
            walletRedirect: 'Redirecting to the payment system...',
            profileSaved: 'Profile information has been saved!',
            nameRequired: 'First name cannot be empty.',
            currentPasswordRequired: 'Enter your current password.',
            passwordMin: 'Password must be at least 6 characters long.',
            securitySaved: 'Security settings have been saved!',
            privacySaved: 'Privacy settings have been saved!',
            deleteAdConfirm: 'Are you sure you want to delete this ad?',
            adDeleted: 'Ad deleted.',
            freezeConfirm: 'Are you sure you want to freeze your account? All active ads will be hidden.',
            accountFrozen: 'Your account has been frozen. Signing out...',
            deleteConfirmOne: 'WARNING: Your account and all your data will be deleted permanently. Do you want to continue?',
            deleteConfirmTwo: 'Final confirmation: This action CANNOT BE UNDONE. Do you want to delete it?',
            accountDeleted: 'Your account has been deleted. Redirecting...',
            promoNotReady: 'The ad promotion section is not connected to the backend yet.',
            copySuccess: 'Referral link copied!'
        },
        RUS: {
            userFallback: 'пользователь',
            roleAdmin: 'Админ-аккаунт',
            roleVip: 'VIP-аккаунт',
            rolePro: 'PRO-аккаунт',
            roleStandard: 'Стандартный аккаунт',
            adminSwitch: 'Перейти в админку',
            adminPanel: 'Админ-панель',
            dashboardWelcome: 'Добро пожаловать, {{name}}. Ознакомьтесь с вашей статистикой за сегодня.',
            statusActive: 'Активно',
            statusPending: 'На проверке',
            statusRejected: 'Отклонено',
            statusArchived: 'В архиве',
            statusSold: 'Продано',
            noAds: 'У вас пока нет объявлений.',
            loadingAds: 'Загрузка объявлений...',
            adsLoadError: 'Не удалось загрузить объявления.',
            walletRedirect: 'Переход к платежной системе...',
            profileSaved: 'Данные профиля сохранены!',
            nameRequired: 'Имя не может быть пустым.',
            currentPasswordRequired: 'Введите текущий пароль.',
            passwordMin: 'Пароль должен содержать не менее 6 символов.',
            securitySaved: 'Настройки безопасности сохранены!',
            privacySaved: 'Настройки конфиденциальности сохранены!',
            deleteAdConfirm: 'Вы уверены, что хотите удалить это объявление?',
            adDeleted: 'Объявление удалено.',
            freezeConfirm: 'Вы уверены, что хотите заморозить аккаунт? Все активные объявления будут скрыты.',
            accountFrozen: 'Ваш аккаунт заморожен. Выполняется выход...',
            deleteConfirmOne: 'ВНИМАНИЕ: Ваш аккаунт и все данные будут удалены навсегда. Продолжить?',
            deleteConfirmTwo: 'Последнее подтверждение: Это действие НЕЛЬЗЯ ОТМЕНИТЬ. Удалить?',
            accountDeleted: 'Ваш аккаунт удален. Перенаправление...',
            promoNotReady: 'Раздел продвижения объявления пока не подключен к backend.',
            copySuccess: 'Реферальная ссылка скопирована!'
        }
    };

    class ToastNotifier {
        constructor() {
            this.container = document.querySelector('.cab-toast-container');
            if (!this.container) {
                this.container = document.createElement('div');
                this.container.className = 'cab-toast-container';
                document.body.appendChild(this.container);
            }
        }

        show(message, type = 'success', duration = 3000) {
            const toast = document.createElement('div');
            toast.className = `cab-toast cab-toast-${type}`;

            let iconClass = 'fas fa-info';
            if (type === 'success') iconClass = 'fas fa-check';
            if (type === 'warning') iconClass = 'fas fa-exclamation';
            if (type === 'error') iconClass = 'fas fa-times';

            toast.innerHTML = `
                <div class="cab-toast-icon"><i class="${iconClass}"></i></div>
                <span>${message}</span>
            `;

            this.container.appendChild(toast);
            setTimeout(() => toast.classList.add('show'), 10);
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 400);
            }, duration);
        }
    }

    window.toast = new ToastNotifier();
    const toast = window.toast;

    function getToken() {
        if (typeof window.getAuthToken === 'function' && window.getAuthToken !== getToken) {
            const t = window.getAuthToken();
            if (t) return t;
        }
        if (typeof window.getToken === 'function' && window.getToken !== getToken) {
            const t = window.getToken();
            if (t) return t;
        }
        const candidates = [
            sessionStorage.getItem('token'),
            localStorage.getItem('token'),
            sessionStorage.getItem('adminToken'),
            localStorage.getItem('adminToken'),
            sessionStorage.getItem('accessToken'),
            localStorage.getItem('accessToken')
        ];
        for (const c of candidates) {
            if (c && c !== 'null' && c !== 'undefined') return c.trim().replace(/^["']+|["']+$/g, '');
        }
        return '';
    }

    function getCurrentLang() {
        const lang = localStorage.getItem('lang');
        return lang === 'ENG' || lang === 'RUS' ? lang : 'AZ';
    }

    function getLocale() {
        const localeMap = {
            AZ: 'az-AZ',
            ENG: 'en-GB',
            RUS: 'ru-RU'
        };

        return localeMap[getCurrentLang()] || 'az-AZ';
    }

    function t(key, fallback = '') {
        const lang = getCurrentLang();
        return CABINET_TRANSLATIONS[lang]?.[key]
            || window.translations?.[lang]?.[key]
            || fallback;
    }

    window.cabinetT = t;

    // Immediate early render from storage to avoid any layout flash
    try {
        const earlyUser = getStoredUser();
        if (earlyUser) renderCurrentUser(earlyUser);
    } catch (e) { }

    const BILLING_COPY = {
        AZ: {
            billingHeading: 'Satıcı paketləri və ödənişlər',
            subtitle: 'Hesabınıza uyğun satıcı paketini seçin, reklam kreditləri ilə satışlarınızı sürətləndirin.',
            topUpBalance: 'Balansı artır',
            currentPackage: 'Cari paket',
            historyTitle: 'Ödəniş tarixçəsi',
            walletBalance: 'Balans',
            selectedDuration: 'Müddət',
            nextPayment: 'Növbəti ödəniş',
            whyUpgrade: 'Niyə yüksəldəsiniz?',
            highlightTitle: 'Daha çox görünürlük, çevik reklam kreditləri',
            highlightFastTitle: 'Sürətli seçim',
            highlightFastText: 'Paket, müddət və ödəniş üsulu bir yerdə aydın göstərilir.',
            highlightGrowthTitle: 'Aydın üstünlüklər',
            highlightGrowthText: 'Hər paket üzrə aktiv elan sayı və reklam kreditləri əvvəlcədən görünür.',
            highlightTrustTitle: 'Etibarlı ödəniş',
            highlightTrustText: 'Ödənişdən əvvəl yekun məbləğ və seçilmiş üsul dəqiq göstərilir.',
            choosePackage: 'Satıcı paketi seçin',
            choosePackageHint: 'Elan sayınıza və satış həcminizə uyğun satıcı paketini seçin.',
            duration30: '30 gün',
            paymentMethod: 'Ödəniş üsulu',
            paymentMethodHint: 'Ödənişi tamamlamaq üçün uyğun üsulu seçin.',
            orderSummary: 'Sifariş xülasəsi',
            summaryPackage: 'Paket',
            summaryDuration: 'Müddət',
            summaryMethod: 'Üsul',
            summaryTotal: 'Yekun',
            confirmPurchase: 'Paketi aktivləşdir',
            needBalance: 'Balansı artır',
            historyHint: 'Son ödənişlər və aktivləşdirmələr burada görünür.',
            historyEmpty: 'Hələ heç bir ödəniş əməliyyatı yoxdur.',
            currentPlan: 'Cari plan',
            freePlan: 'Pulsuz',
            featuredPopular: 'Ən çox seçilən',
            featuredMax: 'Maksimum güc',
            methodWallet: 'Daxili balans',
            methodWalletDesc: 'Balans kifayət edirsə, paket dərhal aktivləşir.',
            methodCard: 'Bank kartı',
            methodCardDesc: 'Visa və Mastercard ilə onlayn ödəniş edin.',
            methodTransfer: 'Köçürmə / qaimə',
            methodTransferDesc: 'Hüquqi şəxslər üçün qaimə və bank köçürməsi.',
            enoughBalance: 'Balans kifayətdir',
            lowBalance: 'Balans azdır',
            fastest: 'Ən sürətli',
            secure: 'Təhlükəsiz',
            pendingLabel: 'Gözləyir',
            inactiveStatus: 'Aktiv deyil',
            currentPackageNoteStandard: 'Hazırda standart hesabdan istifadə edirsiniz. Satıcı paketləri ilə elanlarınızı önə çıxarın.',
            currentPackageNoteMini: 'Satıcı Mini paketi: 15 aktiv elan və 12 reklam krediti ilə dərhal satışa başlayın.',
            currentPackageNotePlus: 'Satıcı Plus paketi: 40 aktiv elan, 30 reklam krediti və hədəfli saat rejimləri aktivdir.',
            currentPackageNoteMax: 'Satıcı Max paketi: 90 aktiv elan, 70 reklam krediti, saat sınağı və dərin analitika aktivdir.',
            currentPackageNoteVip: 'Satıcı Plus paketi aktivdir.',
            currentPackageNotePro: 'Satıcı Max paketi aktivdir.',
            nextPaymentNone: 'Planlaşdırılmayıb',
            daysRemaining: '{{count}} gün qalıb',
            activeDurationNone: 'Aktiv deyil',
            noPaymentRequired: 'Ödəniş tələb olunmur',
            purchaseSuccess: 'Paket uğurla aktivləşdirildi.',
            insufficientBalance: 'Balans kifayət etmir. Əvvəlcə balansınızı artırın.',
            redirectCard: 'Kart ödənişinə keçid başladılır.',
            redirectTransfer: 'Qaimə və köçürmə məlumatları açılır.',
            historyPaid: 'Ödənilib',
            historyPending: 'Gözləyir',
            historyPackage: 'paketi',
            historyActivated: 'aktiv edildi',
            historyMethod: 'Üsul',
            package30DaysNotice: 'Bütün paketlər alış tarixindən başlayaraq 30 gün qüvvədədir (90 günlük seçim yoxdur)',
            miniDescription: 'Başlanğıc və fərdi satıcılar üçün optimal seçim.',
            plusDescription: 'Aktiv satış edən və reklamını planlaşdırmaq istəyən satıcılar üçün.',
            maxDescription: 'Yüksək dövriyyə və dərin analitika istəyən peşəkar satıcılar üçün.',
            miniFeature1: '15 aktiv elan limiti',
            miniFeature2: '12 reklam krediti (aylıq)',
            miniFeature3: 'Reklam dərhal başlayır',
            miniFeature4: 'Statistika: baxış sayı, elan kartına klik və telefon/WhatsApp klikləri',
            plusFeature1: '40 aktiv elan limiti',
            plusFeature2: '30 reklam krediti (aylıq)',
            plusFeature3: 'Hazır saat rejimləri: Səhər (07:00–10:00), Nahar (12:00–14:00), Axşam (19:00–23:00), Həftə sonu',
            plusFeature4: 'Növbəti 7 gün üçün reklam planlaşdırma',
            plusFeature5: 'Maraq xəritəsi (baxış gün və saatları; məlumat azdırsa “Məlumat azdır” bildirişi)',
            plusFeature6: 'Elan sağlamlığı tövsiyələri (şəkil sayı, təsvir uzunluğu, əlaqə nisbəti)',
            maxFeature1: '90 aktiv elan limiti',
            maxFeature2: '70 reklam krediti (aylıq)',
            maxFeature3: 'Plus-dakı bütün saat rejimləri və aylıq reklam təqvimi',
            maxFeature4: 'Saat sınağı (A/B Test: Səhər, nahar, axşam baxış müqayisəsi)',
            maxFeature5: 'Reklam effekti (eyni müddət üzrə əvvəl/sonra baxış və əlaqə kliklərinin müqayisəsi — "reklam dövründə rəqəmlər belə dəyişdi")',
            maxFeature6: 'Aylıq xülasə (ən çox baxılan elan, ən çox əlaqə klikli elan, kredit istifadəsi)',
            maxFeature7: 'Excel / CSV ilə kütləvi elan yükləmə',
            packageRulesTitle: 'Paket qaydaları və şərtlər',
            ruleLimitTitle: 'Elan limiti:',
            ruleLimitDesc: 'Eyni anda aktiv olan elanların sayını ifadə edir (Mini: 15, Plus: 40, Max: 90).',
            ruleCreditsTitle: 'Reklam kreditləri:',
            ruleCreditsDesc: '3 günlük irəli çəkmə — 1 kredit (start, +24s, +48s qaldırılır), 3 günlük VIP — 2 kredit, 7 günlük VIP — 4 kredit, 3 günlük Təcili satış — 1 kredit. Kreditlər 30 gün sonra sıfırlanır və növbəti dövrə keçmir.',
            ruleSingleCampaignTitle: 'Tək kampaniya qaydası:',
            ruleSingleCampaignDesc: 'Eyni elanda eyni anda yalnız bir irəli çəkmə kampaniyası işləyə bilər.',
            ruleRotationTitle: 'VIP “Seçilmiş telefonlar” vitrini:',
            ruleRotationDesc: 'Eyni anda 8–12 elan növbəli dəyişir. Eyni satıcı maksimum 3 yer tuta bilər. Elan satıldıqda blokdan çıxarılır. Yetərli VIP elan olmadıqda yalnız mövcud olanlar göstərilir. VIP nişanı “təsdiqlənmiş satıcı” mənası vermir.',
            rulePeriodTitle: 'Dövrün başa çatması və elanlar:',
            rulePeriodDesc: 'Paket bitəndə elanlar silinmir; limitdən artıq elanlar dayandırılır. Reklam bitməzdən 12 saat əvvəl satıcıya bildiriş göndərilir.',
            ruleRefundTitle: 'Kompensasiya (24 saat):',
            ruleRefundDesc: 'Elan reklamın ilk 24 saatında satılsa, istifadə olunmamış reklam kreditinin yarısı (50%) bir dəfə geri qaytarıla bilər.',
            ruleClicksTitle: 'Əlaqə statistikası:',
            ruleClicksDesc: 'Əlaqə kliki zəng və ya mesajın baş tutması kimi göstərilmir; bu yalnız əlaqə düyməsinə klik sayıdır.',
            ruleTransparencyTitle: 'Obyektiv təqdimat & Dəqiqlik:',
            ruleTransparencyDesc: 'Reklam effekti göstəricisi “reklam səbəb oldu” kimi yox, “reklam dövründə rəqəmlər belə dəyişdi” kimi təqdim olunur. Hazır olmayan heç bir funksiya aktiv kimi göstərilmir.',
            balanceShortfall: 'Balansınızda {{amount}} AZN çatışmır',
            topUpMissingBtn: 'Balansı artır (+{{amount}} AZN)',
            selectNow: 'Seç',
            selectedNow: 'Seçildi',
            includedPlan: 'Daxildir',
            perPeriod: 'müddət üçün'
        },
        ENG: {
            billingHeading: 'Packages and payments',
            subtitle: 'Choose the right package, complete payment, and activate the benefits instantly.',
            topUpBalance: 'Top up balance',
            currentPackage: 'Current package',
            historyTitle: 'Payment history',
            walletBalance: 'Balance',
            selectedDuration: 'Duration',
            nextPayment: 'Next payment',
            whyUpgrade: 'Why upgrade?',
            highlightTitle: 'More visibility, less friction',
            highlightFastTitle: 'Faster selection',
            highlightFastText: 'Package, term, and payment method are shown together.',
            highlightGrowthTitle: 'Clear value',
            highlightGrowthText: 'Each plan explains the visibility and listing difference.',
            highlightTrustTitle: 'Safer checkout',
            highlightTrustText: 'The final amount and method are confirmed before payment.',
            choosePackage: 'Choose a package',
            choosePackageHint: 'Pick the level that matches your activity.',
            duration30: '30 days',
            duration90: '90 days',
            paymentMethod: 'Payment method',
            paymentMethodHint: 'Select the payment channel you want to use.',
            orderSummary: 'Order summary',
            summaryPackage: 'Package',
            summaryDuration: 'Duration',
            summaryMethod: 'Method',
            summaryTotal: 'Total',
            confirmPurchase: 'Activate package',
            needBalance: 'Need balance?',
            historyHint: 'Your recent transactions appear here.',
            historyEmpty: 'No payment activity yet.',
            currentPlan: 'Current plan',
            freePlan: 'Free',
            featuredPopular: 'Popular',
            featuredMax: 'Maximum',
            methodWallet: 'Internal wallet',
            methodWalletDesc: 'If balance is enough, activation is instant.',
            methodCard: 'Bank card',
            methodCardDesc: 'Pay online with Visa or Mastercard.',
            methodTransfer: 'Transfer / invoice',
            methodTransferDesc: 'Invoice and transfer flow for legal entities.',
            enoughBalance: 'Enough balance',
            lowBalance: 'Low balance',
            fastest: 'Fastest',
            secure: 'Secure',
            pendingLabel: 'Pending',
            inactiveStatus: 'Inactive',
            currentPackageNoteStandard: 'You are on the standard account. Upgrade for more visibility.',
            currentPackageNoteVip: 'VIP gives your listings more attention in the feed.',
            currentPackageNotePro: 'PRO unlocks maximum visibility and premium placement.',
            nextPaymentNone: 'Not scheduled',
            daysRemaining: '{{count}} days left',
            activeDurationNone: 'Inactive',
            noPaymentRequired: 'No payment required',
            purchaseSuccess: 'Package activated successfully.',
            insufficientBalance: 'Not enough balance. Top up first.',
            redirectCard: 'Redirecting to card payment.',
            redirectTransfer: 'Opening invoice and transfer instructions.',
            historyPaid: 'Paid',
            historyPending: 'Pending',
            historyPackage: 'package',
            historyActivated: 'activated',
            historyMethod: 'Method',
            package30DaysNotice: 'All packages are valid for 30 days from the purchase date',
            standardDescription: 'Free starting package for individual sellers.',
            vipDescription: 'For active sellers wanting more listings and stronger visibility.',
            proDescription: 'Maximum performance package for top sellers and power users.',
            standardFeature1: '2 active listings',
            standardFeature2: 'Listing views and card click count',
            vipFeature1: '10 active listings',
            vipFeature2: 'Views, card clicks, contact clicks, and favorites statistics',
            vipFeature3: 'Feature 5 different listings in the VIP section for 3 days each',
            vipFeature4: '5 bump-up campaigns of 3 days (once daily, 3 bump-ups total)',
            vipFeature5: 'VIP badge, subtle colored border, and 7-day analytics chart',
            proFeature1: '25 active listings',
            proFeature2: 'All VIP analytics, 30-day chart, listing performance comparison, and monthly summary',
            proFeature3: 'Feature 5 different listings in the VIP section for 7 days each',
            proFeature4: '9 bump-up campaigns of 3 days (once daily)',
            proFeature5: 'Scheduled date and time planning for bump-ups',
            proFeature6: 'PRO badge on all active listings, subtle gradient border, and soft shadow (non-blinking)',
            packageRulesTitle: 'Package Rules & Terms',
            ruleLimitTitle: 'Listing limit:',
            ruleLimitDesc: 'Represents simultaneously active listings (Standard: 2, VIP: 10, PRO: 25).',
            ruleRotationTitle: 'Rotational VIP display:',
            ruleRotationDesc: 'Listings in the VIP section rotate fairly; no permanent top spot is promised.',
            rulePeriodTitle: 'Period expiration:',
            rulePeriodDesc: 'When the 30-day period ends, unused promo rights reset and active package promos pause.',
            ruleWarningTitle: 'Duration warning:',
            ruleWarningDesc: 'A warning is displayed before starting if insufficient campaign time remains in the period.',
            ruleDowngradeTitle: 'Downgrade to Standard:',
            ruleDowngradeDesc: 'If not renewed, the account switches to Standard; user keeps 2 active listings while others are paused without deletion.',
            ruleDataTitle: 'Data preservation:',
            ruleDataDesc: 'Listings and past analytics are never deleted; new period metrics calculate separately.',
            ruleClicksTitle: 'Contact analytics:',
            ruleClicksDesc: 'Contact button clicks reflect button presses only, not confirmed calls or messages.',
            ruleTransparencyTitle: 'Transparency:',
            ruleTransparencyDesc: 'Unfinished or unready features are never represented as active or operational.',
            balanceShortfall: 'Insufficient balance: {{amount}} AZN needed',
            topUpMissingBtn: 'Top up balance (+{{amount}} AZN)',
            selectNow: 'Choose',
            selectedNow: 'Selected',
            includedPlan: 'Included',
            perPeriod: 'per period'
        },
        RUS: {
            billingHeading: 'Пакеты и платежи',
            subtitle: 'Выберите подходящий пакет, завершите оплату и сразу активируйте преимущества.',
            topUpBalance: 'Пополнить баланс',
            currentPackage: 'Текущий пакет',
            historyTitle: 'История платежей',
            walletBalance: 'Баланс',
            selectedDuration: 'Срок',
            nextPayment: 'Следующий платеж',
            whyUpgrade: 'Зачем повышать тариф?',
            highlightTitle: 'Больше видимости, меньше лишних шагов',
            highlightFastTitle: 'Быстрый выбор',
            highlightFastText: 'Пакет, срок и способ оплаты собраны в одном месте.',
            highlightGrowthTitle: 'Понятные преимущества',
            highlightGrowthText: 'Лимиты и уровень видимости каждого пакета видны сразу.',
            highlightTrustTitle: 'Надежная оплата',
            highlightTrustText: 'Перед оплатой показываются итоговая сумма и выбранный способ.',
            choosePackage: 'Выберите пакет',
            choosePackageHint: 'Подберите пакет под количество объявлений и ваш темп продаж.',
            duration30: '30 дней',
            duration90: '90 дней',
            paymentMethod: 'Способ оплаты',
            paymentMethodHint: 'Выберите удобный способ для завершения оплаты.',
            orderSummary: 'Сводка заказа',
            summaryPackage: 'Пакет',
            summaryDuration: 'Срок',
            summaryMethod: 'Способ',
            summaryTotal: 'Итого',
            confirmPurchase: 'Активировать пакет',
            needBalance: 'Пополнить баланс',
            historyHint: 'Здесь отображаются последние платежи и активации.',
            historyEmpty: 'Платежных операций пока нет.',
            currentPlan: 'Текущий план',
            freePlan: 'Бесплатно',
            featuredPopular: 'Самый популярный',
            featuredMax: 'Максимум',
            methodWallet: 'Внутренний баланс',
            methodWalletDesc: 'Если средств достаточно, пакет активируется сразу.',
            methodCard: 'Банковская карта',
            methodCardDesc: 'Онлайн-оплата картами Visa и Mastercard.',
            methodTransfer: 'Перевод / счет',
            methodTransferDesc: 'Счет и банковский перевод для юридических лиц.',
            enoughBalance: 'Средств хватает',
            lowBalance: 'Недостаточно средств',
            fastest: 'Быстрее всего',
            secure: 'Безопасно',
            pendingLabel: 'Ожидает',
            inactiveStatus: 'Не активен',
            currentPackageNoteStandard: 'Сейчас у вас стандартный аккаунт. Обновите пакет для большей видимости.',
            currentPackageNoteVip: 'VIP-пакет делает ваши объявления заметнее и привлекает больше внимания.',
            currentPackageNotePro: 'PRO-пакет дает максимальную видимость и приоритетное размещение.',
            nextPaymentNone: 'Не запланирован',
            daysRemaining: 'Осталось {{count}} дней',
            activeDurationNone: 'Не активен',
            noPaymentRequired: 'Оплата не требуется',
            purchaseSuccess: 'Пакет успешно активирован.',
            insufficientBalance: 'Недостаточно средств. Сначала пополните баланс.',
            redirectCard: 'Запускается переход к оплате картой.',
            redirectTransfer: 'Открываются реквизиты для счета и перевода.',
            historyPaid: 'Оплачено',
            historyPending: 'Ожидает',
            historyPackage: 'пакет',
            historyActivated: 'активирован',
            historyMethod: 'Способ',
            package30DaysNotice: 'Все пакеты действуют 30 дней с даты покупки',
            standardDescription: 'Бесплатный стартовый пакет для частных продавцов.',
            vipDescription: 'Для активных продавцов, которым нужно больше объявлений и лучшая видимость.',
            proDescription: 'Максимальный пакет для активных продавцов с приоритетным размещением.',
            standardFeature1: '2 активных объявления',
            standardFeature2: 'Количество просмотров объявления и кликов по карточке',
            vipFeature1: '10 активных объявлений',
            vipFeature2: 'Просмотры, клики по карточке, клики по контактам и добавления в избранное',
            vipFeature3: 'Показ 5 различных объявлений в VIP-разделе по 3 дня каждое',
            vipFeature4: '5 кампаний поднятия на 3 дня (по 1 разу в день, всего 3 поднятия)',
            vipFeature5: 'VIP-значок, тонкая цветная рамка и 7-дневный график статистики',
            proFeature1: '25 активных объявлений',
            proFeature2: 'Вся статистика VIP, 30-дневный график, сравнение объявлений и ежемесячный отчет',
            proFeature3: 'Показ 5 различных объявлений в VIP-разделе по 7 дней каждое',
            proFeature4: '9 кампаний поднятия на 3 дня (по 1 разу в день)',
            proFeature5: 'Планирование даты и времени поднятия',
            proFeature6: 'PRO-значок на всех активных объявлениях, изящная градиентная рамка и мягкая тень (без мерцания)',
            packageRulesTitle: 'Правила и условия пакетов',
            ruleLimitTitle: 'Лимит объявлений:',
            ruleLimitDesc: 'Количество одновременно активных объявлений (Стандарт: 2, VIP: 10, PRO: 25).',
            ruleRotationTitle: 'Ротация в VIP:',
            ruleRotationDesc: 'Объявления в VIP-разделе показываются по очереди; постоянное первое место не гарантируется.',
            rulePeriodTitle: 'Окончание периода:',
            rulePeriodDesc: 'По истечении 30 дней неиспользованные рекламные права обнуляются, а активные промо-кампании останавливаются.',
            ruleWarningTitle: 'Предупреждение о сроке:',
            ruleWarningDesc: 'Если до конца периода не хватает времени на полную кампанию, перед запуском отображается предупреждение.',
            ruleDowngradeTitle: 'Переход на Стандарт:',
            ruleDowngradeDesc: 'При непродлении аккаунт переходит на Стандарт; пользователь выбирает 2 активных объявления, остальные приостанавливаются без удаления.',
            ruleDataTitle: 'Сохранение данных:',
            ruleDataDesc: 'Объявления и прошлая статистика не удаляются; показатели нового периода рассчитываются отдельно.',
            ruleClicksTitle: 'Статистика контактов:',
            ruleClicksDesc: 'Клик по кнопке связи отражает только нажатие, а не факт состоявшегося звонка или сообщения.',
            ruleTransparencyTitle: 'Честность сервиса:',
            ruleTransparencyDesc: 'Неготовые функции никогда не выдаются за активные или работающие.',
            balanceShortfall: 'Недостаточно средств: не хватает {{amount}} AZN',
            topUpMissingBtn: 'Пополнить баланс (+{{amount}} AZN)',
            selectNow: 'Выбрать',
            selectedNow: 'Выбрано',
            includedPlan: 'Включено',
            perPeriod: 'за период'
        }
    };

    const BILLING_PACKAGES = [
        {
            id: 'mini',
            names: { AZ: 'Satıcı Mini', ENG: 'Seller Mini', RUS: 'Продавец Мини' },
            icon: 'fa-box',
            descriptionKey: 'miniDescription',
            featureKeys: ['miniFeature1', 'miniFeature2', 'miniFeature3', 'miniFeature4'],
            prices: { 30: 15.90 },
            activeLimit: 15,
            adCredits: 12,
            perCredit: '1 kredit = 1.33 AZN',
            bonusNote: '🎁 İlk Mini alımda +1 Flash Boost hədiyyə'
        },
        {
            id: 'plus',
            names: { AZ: 'Satıcı Plus', ENG: 'Seller Plus', RUS: 'Продавец Плюс' },
            icon: 'fa-bolt',
            descriptionKey: 'plusDescription',
            featureKeys: ['plusFeature1', 'plusFeature2', 'plusFeature3', 'plusFeature4', 'plusFeature5', 'plusFeature6'],
            prices: { 30: 26.90 },
            featuredLabelKey: 'featuredPopular',
            perCredit: '1 kredit cəmi 0.90 AZN — Ən sərfəli ⭐',
            activeLimit: 40,
            adCredits: 30
        },
        {
            id: 'max',
            names: { AZ: 'Satıcı Max', ENG: 'Seller Max', RUS: 'Продавец Макс' },
            icon: 'fa-crown',
            descriptionKey: 'maxDescription',
            featureKeys: ['maxFeature1', 'maxFeature2', 'maxFeature3', 'maxFeature4', 'maxFeature5', 'maxFeature6', 'maxFeature7'],
            prices: { 30: 49.90 },
            featuredLabelKey: 'featuredMax',
            perCredit: '1 kredit = 0.71 AZN',
            activeLimit: 90,
            adCredits: 70
        }
    ];

    const BILLING_METHODS = [
        { id: 'wallet', icon: 'fa-wallet', nameKey: 'methodWallet', descriptionKey: 'methodWalletDesc', chipKey: 'fastest' },
        { id: 'card', icon: 'fa-credit-card', nameKey: 'methodCard', descriptionKey: 'methodCardDesc', chipKey: 'secure' },
        { id: 'transfer', icon: 'fa-building-columns', nameKey: 'methodTransfer', descriptionKey: 'methodTransferDesc', chipKey: 'pendingLabel' }
    ];

    const BILLING_HISTORY_PREFIX = 'mobilaz_billing_history_';
    const billingState = {
        packageId: 'plus',
        duration: 30,
        method: 'wallet',
        initialized: false
    };

    function billingText(key, fallback = '') {
        const lang = getCurrentLang();
        return BILLING_COPY[lang]?.[key] || BILLING_COPY.AZ?.[key] || fallback;
    }

    function getBillingPackage(packageId) {
        return BILLING_PACKAGES.find((pkg) => pkg.id === packageId) || BILLING_PACKAGES[0];
    }

    function getBillingMethod(methodId) {
        return BILLING_METHODS.find((method) => method.id === methodId) || BILLING_METHODS[0];
    }

    function resolveCurrentPackageId(user) {
        const activePackage = String(user?.activePackage || '').toLowerCase();
        if (activePackage === 'mini' || activePackage === 'plus' || activePackage === 'max') {
            return activePackage;
        }
        if (activePackage === 'vip') return 'plus';
        if (activePackage === 'pro') return 'max';
        return null;
    }

    function getBillingPackageName(packageId) {
        const lang = getCurrentLang();
        const pkg = getBillingPackage(packageId);
        return pkg.names?.[lang] || pkg.names?.AZ || packageId;
    }

    function getBillingPrice(packageId = billingState.packageId, duration = billingState.duration) {
        return Number(getBillingPackage(packageId).prices?.[duration] || 0);
    }

    function isBillingPurchasable(packageId = billingState.packageId) {
        return Boolean(packageId);
    }

    function getBillingHistoryKey(user) {
        return `${BILLING_HISTORY_PREFIX}${user?.email || user?.phone || 'guest'}`;
    }

    function getBillingHistory(user) {
        const raw = localStorage.getItem(getBillingHistoryKey(user));
        if (!raw) return [];

        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveBillingHistory(user, history) {
        localStorage.setItem(getBillingHistoryKey(user), JSON.stringify(history.slice(0, 8)));
    }

    function appendBillingHistory(user, entry) {
        const history = getBillingHistory(user);
        history.unshift(entry);
        saveBillingHistory(user, history);
    }

    function formatCurrency(amount) {
        return `${Number(amount || 0).toLocaleString(getLocale(), {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} AZN`;
    }

    function getBillingCurrentNote(packageId) {
        if (packageId === 'vip') return billingText('currentPackageNoteVip', 'VIP paket elanlarınıza daha çox diqqət gətirir.');
        if (packageId === 'pro') return billingText('currentPackageNotePro', 'PRO paket maksimum görünürlük və prioritet yerləşdirmə verir.');
        return billingText('currentPackageNoteStandard', 'Hazırda standart hesabdan istifadə edirsiniz. Daha çox görünürlük üçün paket seçin.');
    }

    function getBillingActiveDuration(user) {
        const currentPackageId = resolveCurrentPackageId(user);
        if (currentPackageId === 'standard' || !user?.billingExpiresAt) {
            return billingText('activeDurationNone', 'Inactive');
        }

        const expiresAt = new Date(user.billingExpiresAt);
        if (Number.isNaN(expiresAt.getTime())) {
            return billingText('activeDurationNone', 'Inactive');
        }

        const remainingDays = Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
        if (remainingDays <= 0) {
            return billingText('activeDurationNone', 'Inactive');
        }

        return billingText('daysRemaining', '{{count}} days left').replace('{{count}}', String(remainingDays));
    }

    function getBillingNextPayment(user) {
        if (!user?.billingExpiresAt) {
            return billingText('nextPaymentNone', 'Planlasdirilmayib');
        }

        return formatDate(user.billingExpiresAt);
    }

    function syncBillingText() {
        document.querySelectorAll('[data-billing-i18n]').forEach((node) => {
            const key = node.getAttribute('data-billing-i18n');
            if (!key) return;
            node.textContent = billingText(key, node.textContent.trim());
        });
    }

    function renderBillingCurrentCard(user) {
        const currentPackageId = resolveCurrentPackageId(user);
        const currentPackageName = document.getElementById('billingCurrentPackageName');
        const currentBalance = document.getElementById('billingCurrentBalance') || document.getElementById('billingWalletBalance');

        if (currentPackageName) currentPackageName.textContent = getBillingPackageName(currentPackageId);
        if (currentBalance) currentBalance.textContent = formatCurrency(user?.walletBalance || 0);
    }

    function renderBillingPackages(user) {
        const packageGrid = document.getElementById('billingPackagesRow') || document.getElementById('billingPackageGrid');
        if (!packageGrid) return;

        const currentPackageId = resolveCurrentPackageId(user);
        packageGrid.innerHTML = BILLING_PACKAGES.map((pkg) => {
            const price = getBillingPrice(pkg.id, 30);
            const isSelected = billingState.packageId === pkg.id;
            const isPopular = pkg.id === 'plus';
            const isCurrent = currentPackageId === pkg.id;

            let badgeHtml = '';
            if (isCurrent) {
                badgeHtml = `<span class="badge" style="background:#64748b;">${escapeHtml(billingText('currentPlan', 'Cari plan'))}</span>`;
            } else if (isSelected) {
                badgeHtml = `<span class="badge" style="background:#10b981;">✓ ${escapeHtml(billingText('selectedNow', 'Seçildi'))}</span>`;
            } else if (isPopular) {
                badgeHtml = `<span class="badge">${escapeHtml(billingText('featuredPopular', 'Populyar'))}</span>`;
            }

            const buttonLabel = isSelected
                ? `✓ ${escapeHtml(billingText('selectedNow', 'Seçildi'))}`
                : escapeHtml(billingText('selectNow', 'Seç'));

            const durationText = escapeHtml(billingText('duration30', '30 gün'));
            const formattedPrice = price === 0 ? '0' : (price % 1 === 0 ? price.toFixed(0) : price.toFixed(2).replace('.', ','));
            const priceHtml = price === 0
                ? `<b>0</b> <i>AZN / ${escapeHtml(billingText('freePlan', 'Pulsuz'))}</i>`
                : `<b>${formattedPrice}</b> <i>AZN / ${durationText}</i>`;

            // Kredit başına qiymət + Mini bonusu qeydi
            const perCreditHtml = pkg.perCredit
                ? `<div class="pkg-per-credit" style="font-size:11.5px;font-weight:700;${pkg.id === 'plus' ? 'color:#10b981;' : 'color:var(--text-secondary,#8b93ab);'}margin:6px 0 0;">${escapeHtml(pkg.perCredit)}</div>`
                : '';
            const bonusHtml = pkg.bonusNote
                ? `<div style="font-size:11px;font-weight:600;color:#10b981;margin-top:4px;">${escapeHtml(pkg.bonusNote)}</div>`
                : '';

            const features = pkg.featureKeys.map((key) => `
                <li><span class="check">✓</span><span class="feature-text">${escapeHtml(billingText(key, key))}</span></li>
            `).join('');

            return `
                <article class="pkg-card ${isSelected ? 'selected' : ''}" data-package="${pkg.id}" data-package-id="${pkg.id}" role="button" tabindex="0">
                    ${badgeHtml}
                    <div class="pkg-name">${escapeHtml(getBillingPackageName(pkg.id))}</div>
                    <div class="price">${priceHtml}${perCreditHtml}${bonusHtml}</div>
                    <ul>${features}</ul>
                    <button type="button" class="select-btn">${buttonLabel}</button>
                </article>
            `;
        }).join('');
    }

    function renderBillingMethods(user) {
        const methodGrid = document.getElementById('billingMethodsRow') || document.getElementById('billingMethodGrid');
        if (!methodGrid) return;

        const walletBalance = Number(user?.walletBalance || 0);

        methodGrid.innerHTML = BILLING_METHODS.map((method) => {
            const isSelected = billingState.method === method.id;
            let hint = '';
            if (method.id === 'wallet') {
                hint = `Balans: ${formatCurrency(walletBalance)}`;
            } else if (method.id === 'card') {
                hint = 'Visa / Mastercard';
            } else if (method.id === 'transfer') {
                hint = 'Qaimə / Köçürmə';
            }

            return `
                <button type="button" class="pay-tab ${isSelected ? 'active' : ''}" data-method="${method.id}" data-method-id="${method.id}">
                    <div class="pay-tab-title">${escapeHtml(billingText(method.nameKey, method.id))}</div>
                    <div class="sub">${escapeHtml(hint)}</div>
                </button>
            `;
        }).join('');

        const payDesc = document.getElementById('billingMethodDesc') || document.getElementById('billingPayDesc');
        if (payDesc) {
            if (billingState.method === 'wallet') {
                payDesc.textContent = billingText('methodWalletDesc', 'Balans kifayət edirsə, paket dərhal aktivləşir.');
            } else if (billingState.method === 'card') {
                payDesc.textContent = billingText('methodCardDesc', 'Visa və Mastercard ilə onlayn ödəniş edin. 3D Secure ilə qorunur.');
            } else if (billingState.method === 'transfer') {
                payDesc.textContent = billingText('methodTransferDesc', 'Hüquqi şəxslər üçün qaimə və bank köçürməsi.');
            }
        }
    }

    function renderBillingSummary(user = getStoredUser()) {
        const selectedPackage = getBillingPackage(billingState.packageId);
        const selectedMethod = getBillingMethod(billingState.method);
        const total = getBillingPrice();
        const canPurchase = isBillingPurchasable(selectedPackage.id);

        const summaryPackage = document.getElementById('summaryPackage') || document.getElementById('billingSummaryPackage');
        const summaryDuration = document.getElementById('summaryDuration') || document.getElementById('billingSummaryDuration');
        const summaryMethod = document.getElementById('summaryMethod') || document.getElementById('billingSummaryMethod');
        const summaryTotal = document.getElementById('summaryTotal') || document.getElementById('billingSummaryTotal');
        const confirmBtn = document.getElementById('billingConfirmBtn');
        const warnBox = document.getElementById('billingBalanceWarnBox');
        const warnText = document.getElementById('billingBalanceWarnText');
        const walletBtn = document.getElementById('billingGoWalletBtn');
        const walletBalance = Number(user?.walletBalance || 0);

        if (summaryPackage) summaryPackage.textContent = getBillingPackageName(selectedPackage.id);
        if (summaryDuration) summaryDuration.textContent = canPurchase
            ? billingText('duration30', '30 gün')
            : billingText('includedPlan', 'Daxildir');
        if (summaryMethod) summaryMethod.textContent = canPurchase
            ? billingText(selectedMethod.nameKey, selectedMethod.id)
            : billingText('includedPlan', 'Daxildir');
        if (summaryTotal) summaryTotal.textContent = formatCurrency(total);

        if (confirmBtn) {
            confirmBtn.disabled = !canPurchase;
            confirmBtn.classList.toggle('is-disabled', !canPurchase);
            confirmBtn.textContent = canPurchase
                ? billingText('confirmPurchase', 'Paketi aktivləşdir')
                : billingText('noPaymentRequired', 'Ödəniş tələb olunmur');
        }

        const isShortfall = canPurchase && billingState.method === 'wallet' && walletBalance < total;
        const diff = (total - walletBalance).toFixed(2);

        if (warnBox) {
            if (isShortfall) {
                warnBox.style.display = 'block';
                if (warnText) {
                    warnText.textContent = billingText('balanceShortfall', 'Balansınızda {{amount}} AZN çatışmır').replace('{{amount}}', diff);
                }
            } else {
                warnBox.style.display = 'none';
            }
        }

        if (walletBtn) {
            if (isShortfall) {
                walletBtn.style.display = 'block';
                walletBtn.hidden = false;
                walletBtn.textContent = billingText('topUpMissingBtn', 'Balansı artır (+{{amount}} AZN)').replace('{{amount}}', diff);
            } else {
                walletBtn.style.display = 'none';
                walletBtn.hidden = true;
            }
        }
    }

    function renderBillingHistory(user) {
        const historyList = document.getElementById('billingHistoryList');
        if (!historyList) return;

        const history = getBillingHistory(user);
        if (!history.length) {
            historyList.innerHTML = `
                <div class="billing-history-empty" style="text-align: center; padding: 25px; color: var(--text-muted, #94a3b8);">
                    <i class="fas fa-receipt" style="font-size: 26px; margin-bottom: 8px; opacity: 0.6; display: block;"></i>
                    <span>${escapeHtml(billingText('historyEmpty', 'Hələlik heç bir əməliyyat aparılmayıb.'))}</span>
                </div>
            `;
            return;
        }

        historyList.innerHTML = history.map((item) => {
            const isPaid = item.status === 'paid';
            const method = getBillingMethod(item.method);
            const packageName = getBillingPackageName(item.packageId || 'standard');
            const title = `${packageName} ${billingText('historyPackage', 'package')}`;
            const subtitle = `${formatDate(item.date)} - ${billingText('historyMethod', 'Method')}: ${billingText(method.nameKey, method.id)}`;

            return `
                <div class="billing-history-item" style="display:flex; justify-content:space-between; align-items:center; padding:12px 6px; border-bottom:1px solid var(--border-color, rgba(255,255,255,0.05));">
                    <div class="billing-history-main" style="display:flex; align-items:center; gap:12px;">
                        <i class="fas ${method.icon}" style="font-size:18px; color:#10b981;"></i>
                        <div>
                            <strong>${escapeHtml(title)}</strong>
                            <div style="font-size:12px; color:var(--text-muted, #94a3b8);">${escapeHtml(subtitle)}</div>
                        </div>
                    </div>
                    <div class="billing-history-amount" style="text-align:right;">
                        <strong style="color:#10b981;">${escapeHtml(formatCurrency(item.amount || 0))}</strong>
                        <div style="font-size:12px;">${escapeHtml(isPaid ? billingText('historyPaid', 'Paid') : billingText('historyPending', 'Pending'))}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    let currentTxPage = 1;
    let loadedTransactions = [];
    let hasMoreTxPages = true;

    async function loadTransactions(force = false, page = 1) {
        const historyList = document.getElementById('billingHistoryList');
        if (!historyList) return;

        if (force || page === 1) {
            currentTxPage = 1;
            loadedTransactions = [];
            hasMoreTxPages = true;
        } else {
            currentTxPage = page;
        }

        const token = getToken();
        if (!token) {
            renderBillingHistory(getStoredUser());
            return;
        }

        try {
            const typeFilter = document.getElementById('txFilterType')?.value || '';
            const startDate = document.getElementById('txFilterStartDate')?.value || '';
            const endDate = document.getElementById('txFilterEndDate')?.value || '';

            let queryUrl = `${API_BASE}/wallet/transactions?page=${currentTxPage}&limit=10`;
            if (typeFilter) queryUrl += `&type=${encodeURIComponent(typeFilter)}`;
            if (startDate) queryUrl += `&startDate=${encodeURIComponent(startDate)}`;
            if (endDate) queryUrl += `&endDate=${encodeURIComponent(endDate)}`;

            const res = await fetch(queryUrl, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) {
                if (currentTxPage === 1) renderBillingHistory(getStoredUser());
                return;
            }

            const data = await res.json();
            const txList = Array.isArray(data) ? data : (data.transactions || []);
            hasMoreTxPages = Boolean(data.hasNextPage || (txList.length === 10));

            if (currentTxPage === 1) {
                loadedTransactions = txList;
            } else {
                loadedTransactions = loadedTransactions.concat(txList);
            }

            if (!loadedTransactions.length) {
                renderBillingHistory(getStoredUser());
                return;
            }

            const typeLabels = {
                'wallet_topup': 'Balans artımı',
                'topup': 'Balans artımı',
                'deposit': 'Balans artımı',
                'package_purchase': 'Paket alışı',
                'package_wallet': 'Paket alışı',
                'cash_out': 'Vəsait çıxarışı',
                'admin_adjustment': 'Admin düzəlişi'
            };

            const statusBadges = {
                'completed': '<span style="color:#10b981; font-weight:600; font-size:12px; background:rgba(16,185,129,0.12); padding:2px 8px; border-radius:999px;">✓ Uğurlu</span>',
                'paid': '<span style="color:#10b981; font-weight:600; font-size:12px; background:rgba(16,185,129,0.12); padding:2px 8px; border-radius:999px;">✓ Ödənildi</span>',
                'approved': '<span style="color:#10b981; font-weight:600; font-size:12px; background:rgba(16,185,129,0.12); padding:2px 8px; border-radius:999px;">✓ Təsdiqləndi</span>',
                'pending': '<span style="color:#f59e0b; font-weight:600; font-size:12px; background:rgba(245,158,11,0.12); padding:2px 8px; border-radius:999px;">⌛ Gözləmədə</span>',
                'failed': '<span style="color:#ef4444; font-weight:600; font-size:12px; background:rgba(239,68,68,0.12); padding:2px 8px; border-radius:999px;">✗ Uğursuz</span>',
                'cancelled': '<span style="color:#ef4444; font-weight:600; font-size:12px; background:rgba(239,68,68,0.12); padding:2px 8px; border-radius:999px;">✗ Ləğv edildi</span>'
            };

            let html = loadedTransactions.map((tx) => {
                const isPositive = tx.type === 'wallet_topup' || tx.type === 'topup' || tx.type === 'deposit';
                const iconClass = isPositive ? 'fa-arrow-down' : (tx.type === 'cash_out' ? 'fa-arrow-up' : 'fa-box');
                const iconColor = isPositive ? '#10b981' : (tx.type === 'cash_out' ? '#f59e0b' : '#3b82f6');
                const label = typeLabels[tx.type] || tx.description || 'Əməliyyat';
                const dateStr = formatDate(tx.createdAt || tx.date);
                const statusHtml = statusBadges[tx.status] || `<span style="font-size:12px;">${escapeHtml(tx.status || '')}</span>`;
                const amountFormatted = `${isPositive ? '+' : '-'}${Number(tx.amount || 0).toFixed(2)} ${tx.currency || 'AZN'}`;
                const refText = tx.reference || tx.paymentId || tx._id || '';

                return `
                    <div class="billing-history-item" style="display:flex; justify-content:space-between; align-items:center; padding:12px 6px; border-bottom:1px solid var(--border-color, rgba(255,255,255,0.05));">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:36px; height:36px; border-radius:8px; background:${iconColor}15; color:${iconColor}; display:flex; align-items:center; justify-content:center; font-size:15px;">
                                <i class="fas ${iconClass}"></i>
                            </div>
                            <div>
                                <div style="font-weight:600; font-size:14px; color:var(--text-primary);">${escapeHtml(label)}</div>
                                <div style="font-size:12px; color:var(--text-muted, #94a3b8); display:flex; gap:8px;">
                                    <span>${dateStr}</span>
                                    ${refText ? `<span style="opacity:0.7;">#${escapeHtml(refText.substring(0, 10))}</span>` : ''}
                                </div>
                            </div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-weight:700; font-size:14px; color:${isPositive ? '#10b981' : 'inherit'};">${amountFormatted}</div>
                            <div>${statusHtml}</div>
                        </div>
                    </div>
                `;
            }).join('');

            if (hasMoreTxPages) {
                html += `
                    <div style="text-align:center; padding:12px 0;">
                        <button id="loadMoreTransactionsBtn" class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.06); border:1px solid var(--border-color, rgba(255,255,255,0.12)); color:var(--text-primary); padding:7px 18px; border-radius:8px; font-size:13px; cursor:pointer;">
                            <i class="fas fa-chevron-down" style="margin-right:6px;"></i> Daha çox göstər
                        </button>
                    </div>
                `;
            }

            historyList.innerHTML = html;

            const loadMoreBtn = document.getElementById('loadMoreTransactionsBtn');
            if (loadMoreBtn) {
                loadMoreBtn.addEventListener('click', () => {
                    loadMoreBtn.disabled = true;
                    loadMoreBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right:6px;"></i> Yüklənir...';
                    loadTransactions(false, currentTxPage + 1);
                });
            }
        } catch (err) {
            console.warn('Error fetching live transactions:', err);
            if (currentTxPage === 1) renderBillingHistory(getStoredUser());
        }
    }

    const txFilterApplyBtn = document.getElementById('txFilterApplyBtn');
    if (txFilterApplyBtn) {
        txFilterApplyBtn.addEventListener('click', () => {
            loadTransactions(true, 1);
        });
    }
    const txFilterType = document.getElementById('txFilterType');
    if (txFilterType) {
        txFilterType.addEventListener('change', () => {
            loadTransactions(true, 1);
        });
    }

    function renderBillingPanel(user = getStoredUser()) {
        const panel = document.getElementById('panel-billing');
        if (!panel) return;

        syncBillingText();

        const billingHeading = panel.querySelector('.billing-panel-head h3');
        if (billingHeading) billingHeading.textContent = billingText('billingHeading', 'Paketlər və ödənişlər');

        const currentPackageId = resolveCurrentPackageId(user);
        if (!billingState.initialized) {
            billingState.packageId = currentPackageId || 'plus';
            billingState.initialized = true;
        }

        if (!getBillingPackage(billingState.packageId)) {
            billingState.packageId = 'plus';
        }

        renderBillingCurrentCard(user || {});
        renderBillingPackages(user || {});
        renderBillingMethods(user || {});
        renderBillingSummary(user || {});
        loadTransactions();

        document.querySelectorAll('.billing-duration-btn, .dur-btn').forEach((button) => {
            button.classList.toggle('active', Number(button.dataset.duration) === billingState.duration);
        });
    }

    async function openBillingPanel() {
        const tabs = document.querySelectorAll('.tab-link:not(.logout-link)');
        const contents = document.querySelectorAll('.cabinet-tab');
        const settingsTabLink = document.querySelector('.tab-link[data-target="tab-settings"]');
        const settingsPanelButton = document.querySelector('.settings-nav button[onclick*="panel-billing"]');
        const settingsTab = document.getElementById('tab-settings');

        tabs.forEach((tab) => tab.classList.remove('active'));
        contents.forEach((content) => {
            content.style.display = 'none';
            content.classList.remove('active');
        });

        if (settingsTabLink) settingsTabLink.classList.add('active');
        if (settingsTab) {
            settingsTab.style.display = 'block';
            settingsTab.classList.add('active');
        }

        if (window.showSettingsPanel && settingsPanelButton) {
            window.showSettingsPanel('panel-billing', settingsPanelButton);
        }

        // Load real prices from backend before rendering
        try {
            const token = getToken();
            if (token) {
                const resp = await fetch(`${API_BASE}/wallet/packages`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (resp.ok) {
                    const { packages: serverPkgs } = await resp.json();
                    if (Array.isArray(serverPkgs)) {
                        serverPkgs.forEach((sp) => {
                            const pkgId = sp.code?.toLowerCase(); // 'VIP' -> 'vip', 'PRO' -> 'pro'
                            const days = sp.durationDays;
                            const price = sp.price;
                            const localPkg = BILLING_PACKAGES.find((p) => p.id === pkgId);
                            if (localPkg && days && price !== undefined) {
                                localPkg.prices[days] = price;
                            }
                        });
                    }
                }
            }
        } catch (e) {
            // Silently fall back to hardcoded prices
        }

        renderBillingPanel(getStoredUser());
    }

    function bindBillingPanel() {
        const panel = document.getElementById('panel-billing') || document.getElementById('billing-panel');
        if (!panel || panel.dataset.bound === 'true') return;

        panel.dataset.bound = 'true';
        panel.addEventListener('click', (event) => {
            const durationButton = event.target.closest('.billing-duration-btn, .dur-btn');
            if (durationButton) {
                billingState.duration = Number(durationButton.dataset.duration) || 30;
                renderBillingPanel(getStoredUser());
                return;
            }

            const packageOption = event.target.closest('[data-package-id], [data-package], .pkg-card');
            if (packageOption) {
                billingState.packageId = packageOption.getAttribute('data-package-id') || packageOption.getAttribute('data-package') || 'vip';
                renderBillingPanel(getStoredUser());
                return;
            }

            const methodOption = event.target.closest('[data-method-id], [data-method], .pay-tab');
            if (methodOption) {
                if (!isBillingPurchasable()) return;
                billingState.method = methodOption.getAttribute('data-method-id') || methodOption.getAttribute('data-method') || 'wallet';
                renderBillingPanel(getStoredUser());
            }
        });

        panel.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            const interactiveCard = event.target.closest('[data-package-id], [data-package], [data-method-id], [data-method]');
            if (!interactiveCard) return;

            event.preventDefault();
            interactiveCard.click();
        });

        const topUpHandler = (suggestedAmount) => {
            if (typeof window.openTopUpModal === 'function') {
                window.openTopUpModal(suggestedAmount);
            } else {
                openBillingPanel();
            }
        };

        document.getElementById('billingTopUpBtn')?.addEventListener('click', () => topUpHandler());
        document.getElementById('billingTopUpQuickBtn')?.addEventListener('click', () => topUpHandler());
        document.getElementById('billingGoWalletBtn')?.addEventListener('click', () => {
            const user = getStoredUser() || {};
            const price = getBillingPrice();
            const walletBalance = Number(user.walletBalance || 0);
            const diff = Math.max(0, price - walletBalance).toFixed(2);
            topUpHandler(diff);
        });

        document.getElementById('billingConfirmBtn')?.addEventListener('click', async () => {
            const user = getStoredUser() || {};
            const price = getBillingPrice();
            const methodId = billingState.method;

            if (!isBillingPurchasable()) {
                return;
            }

            // Fixed 30-day package productId: 'vip-30', 'pro-30'
            const productId = `${billingState.packageId}-30`;

            const token = getToken();
            if (!token) {
                toast.show(billingText('insufficientBalance', 'Zəhmət olmasa hesabınıza daxil olun.'), 'warning');
                return;
            }

            if (methodId === 'wallet') {
                const walletBalance = Number(user.walletBalance || 0);
                if (walletBalance < price) {
                    const diff = (price - walletBalance).toFixed(2);
                    const msg = billingText('balanceShortfall', 'Balansınızda {{amount}} AZN çatışmır').replace('{{amount}}', diff);
                    toast.show(msg, 'warning');
                    topUpHandler(diff);
                    return;
                }

                const confirmBtn = document.getElementById('billingConfirmBtn');
                if (confirmBtn) {
                    confirmBtn.disabled = true;
                    confirmBtn.classList.add('is-disabled');
                }

                try {
                    // Fetch CSRF token
                    let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
                    let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
                    if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                        try { csrfToken = await window.fetchCsrfToken(); signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || ''; } catch (e) { /* ignore */ }
                    }

                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    };
                    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
                    if (signedCsrf) headers['X-CSRF-Signed-Token'] = signedCsrf;

                    const idempotencyKey = `billing-${billingState.packageId}-${billingState.duration}-${Date.now()}`;
                    const response = await fetch(`${API_BASE}/wallet/packages/purchase`, {
                        method: 'POST',
                        credentials: 'include',
                        headers,
                        body: JSON.stringify({ productId, idempotencyKey })
                    });

                    const _text1 = await response.text();
                    let data;
                    try { data = JSON.parse(_text1); } catch { throw new Error('Server xətası, zəhmət olmasa yenidən cəhd edin'); }

                    if (!response.ok) {
                        let errMsg = data.message || billingText('insufficientBalance', 'Ödəniş uğursuz oldu');
                        if (data.required !== undefined && data.current !== undefined) {
                            errMsg = `Balans kifayət deyil. Lazım: ${data.required} AZN, Balansınız: ${data.current} AZN`;
                        }
                        throw new Error(errMsg);
                    }

                    // Update local user state with server response
                    const nextExpiry = data.packageExpiresAt || data.billingExpiresAt;
                    const updatedUser = {
                        ...user,
                        walletBalance: data.walletBalance !== undefined ? data.walletBalance : user.walletBalance,
                        activePackage: data.activePackage || (billingState.packageId === 'standard' ? null : billingState.packageId.toUpperCase()),
                        billingExpiresAt: nextExpiry || null,
                        packageExpiresAt: nextExpiry || null
                    };

                    persistUser(updatedUser);
                    appendBillingHistory(updatedUser, {
                        packageId: billingState.packageId,
                        duration: billingState.duration,
                        amount: price,
                        method: methodId,
                        status: 'paid',
                        date: new Date().toISOString()
                    });

                    renderCurrentUser(updatedUser);
                    toast.show(billingText('purchaseSuccess', 'Package activated successfully.'), 'success');

                    // Reset initialized so panel re-opens with new activePackage selected
                    billingState.initialized = false;

                    // Re-load ads so VIP badge appears immediately
                    if (typeof loadMyAds === 'function') loadMyAds();

                } catch (err) {
                    toast.show(err.message || billingText('insufficientBalance', 'Ödəniş zamanı xəta baş verdi'), 'error');
                } finally {
                    if (confirmBtn) {
                        confirmBtn.disabled = false;
                        confirmBtn.classList.remove('is-disabled');
                    }
                    renderBillingPanel(getStoredUser());
                }
                return;
            }

            // card / transfer: create a payment session on backend
            const confirmBtn = document.getElementById('billingConfirmBtn');
            if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.classList.add('is-disabled'); }

            try {
                let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
                let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
                if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                    try { csrfToken = await window.fetchCsrfToken(); signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || ''; } catch (e) { /* ignore */ }
                }
                const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
                if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
                if (signedCsrf) headers['X-CSRF-Signed-Token'] = signedCsrf;

                const idempotencyKey = `billing-${billingState.packageId}-${billingState.duration}-${Date.now()}`;
                const response = await fetch(`${API_BASE}/wallet/packages/payment-session`, {
                    method: 'POST',
                    credentials: 'include',
                    headers,
                    body: JSON.stringify({ productId, provider: methodId, idempotencyKey })
                });

                const _text2 = await response.text();
                let data;
                try { data = JSON.parse(_text2); } catch { throw new Error('Server xətası, zəhmət olmasa yenidən cəhd edin'); }
                if (!response.ok) throw new Error(data.message || 'Sessiya yaradıla bilmədi');

                appendBillingHistory(user, {
                    packageId: billingState.packageId,
                    duration: billingState.duration,
                    amount: price,
                    method: methodId,
                    status: 'pending',
                    date: new Date().toISOString()
                });
                renderBillingHistory(getStoredUser());
                toast.show(
                    methodId === 'card'
                        ? billingText('redirectCard', 'Redirecting to card payment.')
                        : billingText('redirectTransfer', 'Opening invoice and transfer instructions.'),
                    'info'
                );

                const checkoutTarget = data.checkoutUrl || data.paymentUrl || data.hostedUrl;
                if (checkoutTarget && typeof checkoutTarget === 'string') {
                    setTimeout(() => {
                        window.location.href = checkoutTarget;
                    }, 600);
                }
            } catch (err) {
                toast.show(err.message || 'Ödəniş sessiyası yaradıla bilmədi', 'error');
            } finally {
                if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.classList.remove('is-disabled'); }
            }
        });
    }

    window.openBillingPanel = openBillingPanel;

    function getStoredUser() {
        if (typeof window.getUser === 'function') {
            const u = window.getUser();
            if (u && (u.email || u.name || u.phone || u._id || u.id)) return u;
        }
        const raw =
            localStorage.getItem('user') ||
            sessionStorage.getItem('user') ||
            localStorage.getItem('mobilaz_current_user') ||
            sessionStorage.getItem('mobilaz_current_user') ||
            localStorage.getItem('adminUser') ||
            sessionStorage.getItem('adminUser') ||
            localStorage.getItem('mobilaz_user') ||
            sessionStorage.getItem('mobilaz_user');

        if (!raw) return null;

        try {
            return JSON.parse(raw);
        } catch {
            return null;
        }
    }

    function getDisplayName(user) {
        return [user?.name, user?.lastName].filter(Boolean).join(' ') || user?.email || t('userFallback', 'İstifadəçi');
    }

    function persistUser(user) {
        if (!user) return;
        const userStr = JSON.stringify(user);
        try { localStorage.setItem('user', userStr); } catch (e) { }
        try { localStorage.setItem('mobilaz_current_user', userStr); } catch (e) { }
        try { sessionStorage.setItem('user', userStr); } catch (e) { }
        try { sessionStorage.setItem('mobilaz_current_user', userStr); } catch (e) { }

        if (user.role === 'admin' || user.isAdmin) {
            const token = sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || localStorage.getItem('token');
            if (token) {
                try { sessionStorage.setItem('adminToken', token); } catch (e) { }
                try { localStorage.setItem('adminToken', token); } catch (e) { }
            }
            try { localStorage.setItem('adminUser', userStr); } catch (e) { }
            try { sessionStorage.setItem('adminUser', userStr); } catch (e) { }
        }
    }

    function getRoleLabel(user) {
        if (user?.role === 'admin') return t('roleAdmin', 'Admin Hesab');
        if (user?.activePackage === 'VIP') return t('roleVip', 'VIP Hesab');
        if (user?.activePackage === 'PRO') return t('rolePro', 'PRO Hesab');
        return t('roleStandard', 'Standart Hesab');
    }

    function ensureAdminShortcut(isAdmin) {
        const adminPanelNav = document.getElementById('adminPanelNav');
        if (adminPanelNav) {
            adminPanelNav.hidden = !isAdmin;
            const adminSwitchLabel = adminPanelNav.querySelector('.menu-left span:last-child');
            if (adminSwitchLabel) {
                adminSwitchLabel.textContent = t('adminSwitch', 'Adminliyə keç');
            }
        }

        if (!isAdmin) {
            return;
        }

        const header = document.querySelector('#tab-profile .cabinet-header');
        if (!header || header.querySelector('#adminPanelButton')) {
            return;
        }

        const newAdButton = header.querySelector('a[href="elan-yerlesdir.html"]');
        const adminButton = document.createElement('a');
        adminButton.id = 'adminPanelButton';
        adminButton.href = 'admin.html';
        adminButton.className = 'btn-primary';
        adminButton.textContent = t('adminPanel', 'Admin paneli');

        if (newAdButton) {
            let actionsWrap = newAdButton.parentElement;
            if (!actionsWrap.classList.contains('cabinet-header-actions')) {
                actionsWrap = document.createElement('div');
                actionsWrap.className = 'cabinet-header-actions';
                header.insertBefore(actionsWrap, newAdButton);
                actionsWrap.appendChild(newAdButton);
            }

            actionsWrap.insertBefore(adminButton, newAdButton);
        } else {
            header.appendChild(adminButton);
        }
    }

    function renderCurrentUser(user) {
        const storedUser = (typeof getStoredUser === 'function' ? getStoredUser() : null) ||
                           (typeof window.getUser === 'function' ? window.getUser() : null) || {};
        const mergedUser = { ...storedUser, ...(user || {}) };

        // Inherit phone or admin role from admin storage if available
        try {
            const rawAdmin = sessionStorage.getItem('adminUser') || localStorage.getItem('adminUser');
            if (rawAdmin) {
                const adminData = JSON.parse(rawAdmin);
                if (adminData) {
                    if (!mergedUser.phone && adminData.phone) mergedUser.phone = adminData.phone;
                    if (adminData.role === 'admin') mergedUser.role = 'admin';
                }
            }
        } catch (e) { }

        // Also if storedUser had phone but user payload didn't, keep stored phone
        if (!mergedUser.phone && storedUser.phone) {
            mergedUser.phone = storedUser.phone;
        }

        if (!mergedUser || (!mergedUser.name && !mergedUser.email && !mergedUser.phone && !mergedUser._id && !mergedUser.id)) return;

        const displayName = getDisplayName(mergedUser);
        const firstName = mergedUser.name || t('userFallback', 'istifadəçi');

        const sidebarUserName = document.getElementById('sidebarUserName');
        const sidebarUserEmail = document.getElementById('sidebarUserEmail');
        const sidebarUserPhone = document.getElementById('sidebarUserPhone');
        const sidebarUserRole = document.getElementById('sidebarUserRole');
        const welcomeText = document.querySelector('#tab-profile .cabinet-header p');
        const walletAmountValue = document.getElementById('walletAmountValue');
        const referralBalanceValue = document.getElementById('referralBalanceValue');
        const referralLink = document.getElementById('referralLink');

        if (sidebarUserName) sidebarUserName.textContent = displayName;
        if (sidebarUserEmail) {
            const emailVal = (mergedUser.email || '').trim();
            let emailSpan = sidebarUserEmail.querySelector('.val');
            if (!emailSpan) {
                sidebarUserEmail.innerHTML = `<i class="fas fa-envelope" style="opacity:0.6;font-size:11px;"></i> <span class="val">${escapeHtml(emailVal || '—')}</span>`;
            } else {
                emailSpan.textContent = emailVal || '—';
            }
            sidebarUserEmail.style.display = emailVal ? 'flex' : 'none';
        }
        if (sidebarUserPhone) {
            const rawPhone = (mergedUser.phone || mergedUser.phoneNumber || '').toString().trim();
            const phoneVal = (rawPhone && rawPhone !== '—' && rawPhone !== '-') ? rawPhone : '';
            let phoneSpan = sidebarUserPhone.querySelector('.val');
            if (!phoneSpan) {
                sidebarUserPhone.innerHTML = `<i class="fas fa-phone" style="opacity:0.6;font-size:11px;"></i> <span class="val">${escapeHtml(phoneVal)}</span>`;
            } else {
                phoneSpan.textContent = phoneVal;
            }
            sidebarUserPhone.style.display = phoneVal ? 'flex' : 'none';
        }
        if (sidebarUserRole) {
            const isAdmin = Boolean(
                mergedUser.role === 'admin' ||
                mergedUser.isAdmin ||
                sessionStorage.getItem('adminToken') ||
                localStorage.getItem('adminToken') ||
                sessionStorage.getItem('adminUser')
            );
            if (isAdmin) {
                sidebarUserRole.setAttribute('data-translate', 'cab-admin-acc');
                sidebarUserRole.textContent = t('roleAdmin', 'Admin Hesab');
                sidebarUserRole.className = 'user-role-badge badge-admin';
            } else if (mergedUser.activePackage === 'VIP' || mergedUser.role === 'vip') {
                sidebarUserRole.setAttribute('data-translate', 'cab-vip-acc');
                sidebarUserRole.textContent = t('roleVip', 'VIP Hesab');
                sidebarUserRole.className = 'user-role-badge badge-vip';
            } else if (mergedUser.activePackage === 'PRO' || mergedUser.role === 'pro') {
                sidebarUserRole.setAttribute('data-translate', 'cab-pro-acc');
                sidebarUserRole.textContent = t('rolePro', 'PRO Hesab');
                sidebarUserRole.className = 'user-role-badge badge-pro';
            } else {
                sidebarUserRole.setAttribute('data-translate', 'cab-standard-acc');
                sidebarUserRole.textContent = t('roleStandard', 'Standart Hesab');
                sidebarUserRole.className = 'user-role-badge';
            }
        }
        if (welcomeText) {
            welcomeText.textContent = t('dashboardWelcome', 'Xoş gəldiniz, {{name}}. Bugünkü statistikanızla tanış olun.').replace('{{name}}', firstName);
        }
        if (walletAmountValue) {
            walletAmountValue.textContent = Number(mergedUser.walletBalance || 0).toLocaleString(getLocale(), {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
        userReferralBumps = Number(mergedUser.referralBumps || 0);
        userReferralVips  = Number(mergedUser.referralVips || 0);

        const referralBumpsValue = document.getElementById('referralBumpsValue');
        if (referralBumpsValue) {
            referralBumpsValue.textContent = userReferralBumps;
        }
        const referralVipsValue = document.getElementById('referralVipsValue');
        if (referralVipsValue) {
            referralVipsValue.textContent = userReferralVips;
        }
        if (referralBalanceValue) {
            referralBalanceValue.textContent = Number(mergedUser.referralCredits || 0).toLocaleString(getLocale(), {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
        userReferralBalance = Number(mergedUser.referralCredits || 0);
        if (referralLink) {
            setReferralLink(mergedUser.referralCode);
        }
        renderSocialConnections(mergedUser);

        const profileFirstName = document.getElementById('profileFirstName');
        const profileLastName = document.getElementById('profileLastName');
        const profileEmail = document.getElementById('profileEmail');
        const profilePhone = document.getElementById('profilePhone');
        const twoFactorCheckbox = document.getElementById('two_fa');
        const privacyShowPhone = document.getElementById('privacyShowPhone');
        const privacyAllowMessages = document.getElementById('privacyAllowMessages');
        const privacyShowOnline = document.getElementById('privacyShowOnline');

        if (profileFirstName) profileFirstName.value = mergedUser.name || '';
        if (profileLastName) profileLastName.value = mergedUser.lastName || '';
        if (profileEmail) profileEmail.value = mergedUser.email || '';
        if (profilePhone) {
            const phoneForInput = mergedUser.phone || '';
            if (typeof setPhoneValue === 'function') {
                setPhoneValue('profilePhone', null, phoneForInput);
            } else {
                profilePhone.value = phoneForInput;
            }
        }
        if (twoFactorCheckbox) twoFactorCheckbox.checked = Boolean(mergedUser.twoFactorEnabled);
        if (privacyShowPhone) privacyShowPhone.checked = mergedUser.privacySettings?.showPhone ?? true;
        if (privacyAllowMessages) privacyAllowMessages.checked = mergedUser.privacySettings?.allowMessages ?? true;
        if (privacyShowOnline) privacyShowOnline.checked = mergedUser.privacySettings?.showOnlineStatus ?? true;

        const isAdminCheck = Boolean(
            mergedUser.role === 'admin' ||
            mergedUser.isAdmin ||
            sessionStorage.getItem('adminToken') ||
            localStorage.getItem('adminToken') ||
            sessionStorage.getItem('adminUser')
        );
        ensureAdminShortcut(isAdminCheck);
        renderBillingPanel(mergedUser);

        if (window.updateNavbar) {
            window.updateNavbar(mergedUser);
        }
    }

    async function fetchReferralStats() {
        const token = getToken();
        if (!token) return;
        try {
            const response = await fetch(`${API_BASE}/referral/stats`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                const referralCountEl = document.getElementById('referralCount');
                if (referralCountEl) {
                    referralCountEl.textContent = data.totalReferrals !== undefined ? data.totalReferrals : 0;
                }
                const referralBumpsEl = document.getElementById('referralBumpsValue');
                if (referralBumpsEl) {
                    referralBumpsEl.textContent = data.referralBumps !== undefined ? data.referralBumps : 0;
                }
                const referralVipsEl = document.getElementById('referralVipsValue');
                if (referralVipsEl) {
                    referralVipsEl.textContent = data.referralVips !== undefined ? data.referralVips : 0;
                }

                userReferralBumps = Number(data.referralBumps || 0);
                userReferralVips  = Number(data.referralVips || 0);

                if (data.referralCode) {
                    setReferralLink(data.referralCode);
                }

                const campaignCounter = document.getElementById('referralCampaignCounter');
                if (campaignCounter) {
                    campaignCounter.textContent = `${data.campaign?.current || 0} / 3`;
                }
                const campaignBar = document.getElementById('referralCampaignBar');
                if (campaignBar) {
                    const pct = Math.min(100, Math.round(((data.campaign?.current || 0) / 3) * 100));
                    campaignBar.style.width = `${pct}%`;
                }
            }
        } catch (error) {
            console.warn('Failed to fetch referral stats:', error);
        }
    }

    async function hydrateCurrentUser() {
        const token = getToken();
        const storedUser = getStoredUser();

        if (storedUser) {
            renderCurrentUser(storedUser);
        }

        if (!token) {
            return;
        }

        let isCabinetRedirecting = false;
        async function handleCabinet401(res) {
            if (isCabinetRedirecting || window.location.href.includes('login.html')) return;
            isCabinetRedirecting = true;
            const last401 = sessionStorage.getItem('last401Time');
            const now = Date.now();
            if (last401 && (now - parseInt(last401, 10)) < 5000) {
                console.warn('401 loop detected, clearing all tokens');
                ['token', 'accessToken', 'authToken', 'adminToken', 'jwt', 'user', 'mobilaz_current_user', 'adminUser'].forEach(k => {
                    try { localStorage.removeItem(k); } catch (e) { }
                    try { sessionStorage.removeItem(k); } catch (e) { }
                });
                sessionStorage.removeItem('last401Time');
                window.location.href = 'login.html?reason=loop_break';
                return;
            }
            sessionStorage.setItem('last401Time', now.toString());

            const curToken = window.getToken ? window.getToken() : (localStorage.getItem('token') || sessionStorage.getItem('token'));
            try {
                const me = await fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${curToken}` } });
                if (me.status === 401) {
                    ['token', 'accessToken', 'authToken', 'adminToken', 'jwt', 'user', 'mobilaz_current_user', 'adminUser'].forEach(k => {
                        try { localStorage.removeItem(k); } catch (e) { }
                        try { sessionStorage.removeItem(k); } catch (e) { }
                    });
                    window.location.href = 'login.html?expired=1';
                    return;
                }
            } catch (e) { }
            isCabinetRedirecting = false;
        }

        try {
            let response = await fetch(`${API_BASE}/auth/me`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.status === 401 || response.status === 403) {
                await handleCabinet401(response);
                return;
            }

            if (!response.ok) {
                response = await fetch(`${API_BASE}/user/profile`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
            }

            if (!response.ok) {
                return;
            }

            const freshUser = await response.json();
            const existing = getStoredUser() || {};
            const merged = { ...existing, ...freshUser };
            if (!merged.phone && existing.phone) merged.phone = existing.phone;
            persistUser(merged);
            renderCurrentUser(merged);
            // Referal kodu saxlanmış istifadəçidə yoxdursa, statistika API-dan yükləyirik
            if (!currentReferralLink) {
                fetchReferralStats();
            }
        } catch (error) {
            console.warn('Cabinet user hydrate failed:', error);
        }
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatDate(value) {
        if (!value) return '-';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '-';
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
        return `${day} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
    }

    const DEFAULT_AD_IMAGE = '/assets/images/default-ad.svg';

    function getImageUrl(image) {
        if (!image) return DEFAULT_AD_IMAGE;

        const value = String(image).trim().replace(/\\/g, '/');
        if (/^(https?:)?\/\//i.test(value) || /^(data:image\/|blob:)/i.test(value)) return value;

        const frontendPath = value.match(/(?:^|\/)Front[- ]end\/(.*)$/i);
        const normalized = (frontendPath ? frontendPath[1] : value).replace(/^\/+/, '');

        if (/^(assets|Photo)\//i.test(normalized)) return normalized;
        const apiOrigin = API_BASE.replace(/\/api\/?$/, '');
        return `${apiOrigin}/${normalized}`;
    }

    function getUiStatus(status) {
        const s = (status || '').toLowerCase();
        if (s === 'active') return 'active';
        if (s === 'pending') return 'pending';
        return 'expired';
    }

    function getStatusBadge(status) {
        const s = (status || '').toLowerCase();
        const labels = {
            active: t('statusActive', 'Aktiv'),
            pending: t('statusPending', 'Yoxlanılır'),
            rejected: t('statusRejected', 'Rədd edildi'),
            archived: t('statusArchived', 'Arxivdə'),
            sold: t('statusSold', 'Satılıb'),
            Active: t('statusActive', 'Aktiv'),
            Pending: t('statusPending', 'Yoxlanılır'),
            Rejected: t('statusRejected', 'Rədd edildi'),
            Archived: t('statusArchived', 'Arxivdə'),
            Sold: t('statusSold', 'Satılıb')
        };

        return labels[s] || labels[status] || status;
    }

    function getMyAdsList() {
        return document.querySelector('.my-ads-list');
    }

    function updateFilterCounts(ads) {
        const counts = {
            all: ads.length,
            active: ads.filter((ad) => (ad.status || '').toLowerCase() === 'active').length,
            pending: ads.filter((ad) => (ad.status || '').toLowerCase() === 'pending').length,
            expired: ads.filter((ad) => !['active', 'pending'].includes((ad.status || '').toLowerCase())).length
        };

        document.querySelectorAll('.ad-filters .filter-pill').forEach((pill) => {
            const filter = pill.getAttribute('data-filter') || 'all';
            const label = pill.querySelector('span')?.outerHTML || pill.textContent || '';
            pill.innerHTML = `${label} (${counts[filter] || 0})`;
        });
    }

    function applyAdFilter(filterType) {
        document.querySelectorAll('.my-ad-item').forEach((ad) => {
            const status = ad.getAttribute('data-status');
            ad.style.display = filterType === 'all' || status === filterType ? 'flex' : 'none';
        });
    }

    function bindFilterPills() {
        const filterPills = document.querySelectorAll('.ad-filters .filter-pill');
        filterPills.forEach((pill) => {
            pill.addEventListener('click', () => {
                filterPills.forEach((p) => p.classList.remove('active'));
                pill.classList.add('active');
                applyAdFilter(pill.getAttribute('data-filter') || 'all');
            });
        });
    }

    function renderMyAds(ads) {
        const list = getMyAdsList();
        if (!list) return;

        if (!ads.length) {
            list.innerHTML = `
                <div class="cab-glass" style="padding:24px;text-align:center;color:var(--cab-text-secondary);">
                    ${escapeHtml(t('noAds', 'Hələ sizin elanınız yoxdur.'))}
                </div>
            `;
            return;
        }

        list.innerHTML = ads.map((ad) => `
            <div class="my-ad-item cab-glass" data-status="${getUiStatus(ad.status)}" data-id="${escapeHtml(ad._id)}">
                <span class="ad-status-badge">${escapeHtml(getStatusBadge(ad.status))}</span>
                <a href="elan-detail.html?id=${encodeURIComponent(ad._id)}" style="display:contents;text-decoration:none;color:inherit;">
                    <img src="${escapeHtml(getImageUrl(ad.images?.[0]))}" class="my-ad-img" alt="${escapeHtml(ad.brand)}" onerror="this.onerror=null;this.src='${DEFAULT_AD_IMAGE}';">
                    <div class="my-ad-details">
                        <h4>${escapeHtml((ad.title && String(ad.title).trim()) ? String(ad.title).trim() : ([ad.brand, ad.modelName].filter(Boolean).join(' ') || 'Elan'))}</h4>
                        <div class="ad-meta">
                            <span><i class="fas fa-eye"></i> ${ad.views || 0}</span>
                            <span><i class="fas fa-heart"></i> ${ad.favorites || 0}</span>
                            <span><i class="fas fa-calendar-alt"></i> ${escapeHtml(formatDate(ad.createdAt))}</span>
                        </div>
                        <p class="ad-price">${Number(ad.price || 0).toLocaleString(getLocale())} AZN</p>
                        ${ad.promotionRequestStatus === 'pending' ? `
                            <div style="margin-top:6px;">
                                <span style="display:inline-flex; align-items:center; gap:4px; font-size:11px; background:rgba(245,158,11,0.18); color:#f59e0b; padding:3px 8px; border-radius:6px; font-weight:700; border:1px solid rgba(245,158,11,0.3);">
                                    <i class="fas fa-crown"></i> ${escapeHtml(ad.promotionRequest || 'VIP')} Sorğusu Gözləyir
                                </span>
                            </div>
                        ` : ''}
                    </div>
                </a>
                <div class="my-ad-controls">
                    ${(!['active', 'pending'].includes(String(ad.status || '').toLowerCase())) ? `
                        <button type="button" class="btn-action activate-action" data-id="${escapeHtml(ad._id)}" title="Elanı yenidən aktiv et" style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; color: #10b981; border-radius: 8px; padding: 7px 12px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                            <i class="fas fa-play"></i> <span>Aktiv et</span>
                        </button>
                    ` : ''}
                    ${(userReferralBumps > 0 && (ad.status === 'active' || ad.status === 'approved')) ? `
                        <button type="button" class="btn-action btn-quick-bump" data-id="${escapeHtml(ad._id)}" title="Elanı 1 'İrəli çək' bonusu ilə ən ön sıraya çək" style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; color: #10b981; border-radius: 8px; padding: 7px 11px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                            <i class="fas fa-rocket"></i> <span>İrəli çək (${userReferralBumps})</span>
                        </button>
                    ` : ''}
                    <button class="btn-boost" data-id="${escapeHtml(ad._id)}" title="VIP / PRO statusu üçün müraciət et">
                        <i class="fas fa-crown"></i> <span>VIP / PRO Sorğusu</span>
                    </button>
                    <div class="my-ad-actions">
                        <button class="btn-action edit-action" data-id="${escapeHtml(ad._id)}"><i class="fas fa-edit"></i></button>
                        <button class="btn-action delete-action" data-id="${escapeHtml(ad._id)}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async function loadMyAds() {
        const token = getToken();
        const list = getMyAdsList();
        if (!list) return;

        if (!token) {
            list.innerHTML = `
                <div class="cab-glass" style="padding:40px 20px;text-align:center;color:var(--cab-text-secondary);">
                    <i class="fas fa-lock" style="font-size:36px;margin-bottom:12px;display:block;opacity:0.6;"></i>
                    <p style="margin-bottom:12px;">${escapeHtml(t('authRequired', 'Zəhmət olmasa hesabınıza daxil olun.'))}</p>
                    <a href="login.html" class="btn-primary" style="display:inline-block;padding:8px 20px;text-decoration:none;">Giriş</a>
                </div>
            `;
            return;
        }

        list.innerHTML = `
            <div class="cab-glass" style="padding:24px;text-align:center;color:var(--cab-text-secondary);">
                ${escapeHtml(t('loadingAds', 'Elanlar yüklənir...'))}
            </div>
        `;

        try {
            let response = await fetch(`${API_BASE}/listings/my`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }).catch(() => null);
            if (!response || !response.ok) {
                response = await fetch(`${API_BASE}/ads/my`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
            }

            if (response.status === 401 || response.status === 403) {
                if (typeof handleCabinet401 === 'function') {
                    await handleCabinet401(response);
                } else {
                    window.location.href = 'login.html?expired=1';
                }
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || 'Elanlar yüklənmədi');
            }

            const ads = Array.isArray(data.ads) ? data.ads : [];
            renderMyAds(ads);
            updateFilterCounts(ads);

            const activeFilter = document.querySelector('.ad-filters .filter-pill.active')?.getAttribute('data-filter') || 'all';
            applyAdFilter(activeFilter);
        } catch (error) {
            list.innerHTML = `
                <div class="cab-glass" style="padding:24px;text-align:center;color:var(--cab-danger);">
                    ${escapeHtml(error.message || t('adsLoadError', 'Elanlar yüklənmədi.'))}
                </div>
            `;
        }
    }

    async function deleteAd(adId) {
        const token = getToken();
        let response = await fetch(`${API_BASE}/listings/${adId}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${token}`
            }
        }).catch(() => null);
        if (!response || !response.ok) {
            response = await fetch(`${API_BASE}/ads/${adId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Elan silinmədi');
        }
    }

    function bindMyAdActions() {
        const list = getMyAdsList();
        if (!list) return;

        list.addEventListener('click', async (e) => {
            const deleteBtn = e.target.closest('.delete-action');
            const editBtn = e.target.closest('.edit-action');
            const boostBtn = e.target.closest('.btn-boost');
            const quickBumpBtn = e.target.closest('.btn-quick-bump');
            const activateBtn = e.target.closest('.activate-action');

            if (activateBtn) {
                const adId = activateBtn.getAttribute('data-id') || activateBtn.closest('.my-ad-item')?.getAttribute('data-id');
                if (!adId) return;
                try {
                    activateBtn.disabled = true;
                    activateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Aktiv edilir...</span>';
                    let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
                    if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                        try { csrfToken = await window.fetchCsrfToken(); } catch (_) {}
                    }
                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${getToken()}`,
                        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
                    };
                    const res = await fetch(`${API_BASE}/ads/${encodeURIComponent(adId)}/activate`, {
                        method: 'POST',
                        credentials: 'include',
                        headers
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message || 'Elan aktivləşdirilə bilmədi');
                    toast.show(data.message || 'Elan uğurla aktivləşdirildi!', 'success');
                    await loadMyAds();
                } catch (err) {
                    toast.show(err.message, 'error');
                    activateBtn.disabled = false;
                    activateBtn.innerHTML = '<i class="fas fa-play"></i> <span>Aktiv et</span>';
                }
                return;
            }

            if (quickBumpBtn) {
                const adId = quickBumpBtn.getAttribute('data-id') || quickBumpBtn.closest('.my-ad-item')?.getAttribute('data-id');
                if (adId && typeof window.quickBumpAd === 'function') {
                    window.quickBumpAd(adId);
                }
                return;
            }

            if (boostBtn) {
                const adId = boostBtn.getAttribute('data-id') || boostBtn.closest('.my-ad-item')?.getAttribute('data-id');
                window.openPromotionModal(adId);
                return;
            }

            if (editBtn) {
                const adId = editBtn.getAttribute('data-id') || editBtn.closest('.my-ad-item')?.getAttribute('data-id');
                if (adId) {
                    window.location.href = `elan-yerlesdir.html?edit=${encodeURIComponent(adId)}`;
                }
                return;
            }

            if (!deleteBtn) {
                return;
            }

            const adId = deleteBtn.getAttribute('data-id') || deleteBtn.closest('.my-ad-item')?.getAttribute('data-id');
            if (!adId) return;

            if (!confirm(t('deleteAdConfirm', 'Bu elanı silmək istədiyinizdən əminsiniz?'))) {
                return;
            }

            try {
                await deleteAd(adId);
                toast.show(t('adDeleted', 'Elan silindi.'), 'warning');
                await loadMyAds();
            } catch (error) {
                toast.show(error.message, 'error');
            }
        });
    }

    function renderSocialConnections(user) {
        const social = user?.socialConnections || {};
        const cardGoogle = document.getElementById('cardGoogleConnect');
        const cardFacebook = document.getElementById('cardFacebookConnect');
        const googleStatus = document.getElementById('googleConnectStatus');
        const facebookStatus = document.getElementById('facebookConnectStatus');
        const btnGoogle = document.getElementById('btnGoogleAction');
        const btnFacebook = document.getElementById('btnFacebookAction');

        // 1. Google
        const isGoogleConnected = Boolean(social.google || social.googleConnected || social.googleEmail);
        const googleEmail = social.googleEmail || (isGoogleConnected ? (user?.email || '') : '');

        if (cardGoogle) {
            if (isGoogleConnected) {
                cardGoogle.classList.add('connected');
                if (googleStatus) {
                    googleStatus.removeAttribute('data-translate');
                    googleStatus.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981; margin-right:4px;"></i>${escapeHtml(googleEmail || 'Bağlandı')}`;
                }
                if (btnGoogle) {
                    btnGoogle.className = 'btn-disconnect';
                    btnGoogle.setAttribute('data-action', 'disconnect');
                    btnGoogle.innerHTML = `<i class="fas fa-unlink"></i> <span data-translate="cab-unlink">${t('unlink', 'Ayır')}</span>`;
                }
            } else {
                cardGoogle.classList.remove('connected');
                if (googleStatus) {
                    googleStatus.setAttribute('data-translate', 'cab-unlinked');
                    googleStatus.textContent = t('unlinked', 'Bağlanmayıb');
                }
                if (btnGoogle) {
                    btnGoogle.className = 'btn-connect';
                    btnGoogle.setAttribute('data-action', 'connect');
                    btnGoogle.innerHTML = `<span class="btn-action-text" data-translate="cab-link">${t('link', 'Bağla')}</span>`;
                }
            }
        }

        // 2. Facebook
        const isFacebookConnected = Boolean(social.facebook || social.facebookConnected || social.facebookName);
        const facebookName = social.facebookName || (isFacebookConnected ? 'Facebook İstifadəçisi' : '');

        if (cardFacebook) {
            if (isFacebookConnected) {
                cardFacebook.classList.add('connected');
                if (facebookStatus) {
                    facebookStatus.removeAttribute('data-translate');
                    facebookStatus.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981; margin-right:4px;"></i>${escapeHtml(facebookName || 'Bağlandı')}`;
                }
                if (btnFacebook) {
                    btnFacebook.className = 'btn-disconnect';
                    btnFacebook.setAttribute('data-action', 'disconnect');
                    btnFacebook.innerHTML = `<i class="fas fa-unlink"></i> <span data-translate="cab-unlink">${t('unlink', 'Ayır')}</span>`;
                }
            } else {
                cardFacebook.classList.remove('connected');
                if (facebookStatus) {
                    facebookStatus.setAttribute('data-translate', 'cab-unlinked');
                    facebookStatus.textContent = t('unlinked', 'Bağlanmayıb');
                }
                if (btnFacebook) {
                    btnFacebook.className = 'btn-connect';
                    btnFacebook.setAttribute('data-action', 'connect');
                    btnFacebook.innerHTML = `<span class="btn-action-text" data-translate="cab-link">${t('link', 'Bağla')}</span>`;
                }
            }
        }
    }

    function bindStaticButtons() {
        // ── Wallet buttons ────────────────────────────────
        document.querySelectorAll('.btn-wallet').forEach((btn) => {
            btn.addEventListener('click', () => {
                const actionKey = btn.getAttribute('data-translate');
                if (actionKey === 'cab-increase') {
                    if (typeof window.openTopUpModal === 'function') {
                        window.openTopUpModal();
                    } else {
                        openBillingPanel();
                    }
                } else if (actionKey === 'cab-buy-package') {
                    openBillingPanel();
                }
            });
        });

        // ── Helper: API call with Bearer & CSRF token ────────
        async function getCsrfHeaders() {
            let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
            let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
            if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                try {
                    csrfToken = await window.fetchCsrfToken();
                    signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || '';
                } catch (_) {}
            }
            const headers = {};
            if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
            if (signedCsrf) headers['X-CSRF-Signed-Token'] = signedCsrf;
            return headers;
        }

        async function apiPut(endpoint, body) {
            const csrfHeaders = await getCsrfHeaders();
            const res = await fetch(`${API_BASE}/${endpoint}`, {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`,
                    ...csrfHeaders
                },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) {
                const errMsg = Array.isArray(data.errors) && data.errors.length ? data.errors.join(' • ') : (data.message || `HTTP ${res.status}`);
                throw new Error(errMsg);
            }
            return data;
        }

        async function apiPost(endpoint, body = {}) {
            const csrfHeaders = await getCsrfHeaders();
            const res = await fetch(`${API_BASE}/${endpoint}`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`,
                    ...csrfHeaders
                },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) {
                const errMsg = Array.isArray(data.errors) && data.errors.length ? data.errors.join(' • ') : (data.message || `HTTP ${res.status}`);
                throw new Error(errMsg);
            }
            return data;
        }

        async function apiDelete(endpoint, body) {
            const csrfHeaders = await getCsrfHeaders();
            const headers = {
                'Authorization': `Bearer ${getToken()}`,
                ...csrfHeaders
            };
            const opts = { method: 'DELETE', credentials: 'include', headers };
            if (body) {
                headers['Content-Type'] = 'application/json';
                opts.body = JSON.stringify(body);
            }
            const res = await fetch(`${API_BASE}/${endpoint}`, opts);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
            return data;
        }

        function setButtonLoading(btn, loading) {
            if (!btn) return false;
            if (loading) {
                if (btn.disabled) return false;
                btn.disabled = true;
                btn._originalText = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                return true;
            } else {
                btn.disabled = false;
                btn.innerHTML = btn._originalText || btn.innerHTML;
                return true;
            }
        }

        // ── Save Personal Profile → PUT /api/user/profile ──────
        const btnSaveProfile = document.getElementById('btnSaveProfile');
        if (btnSaveProfile) {
            btnSaveProfile.addEventListener('click', async () => {
                const name = document.getElementById('profileFirstName')?.value.trim();
                const lastName = document.getElementById('profileLastName')?.value.trim();
                const email = document.getElementById('profileEmail')?.value.trim();
                const phone = document.getElementById('profilePhone')?.value.trim();

                if (!name) { toast.show(t('nameRequired', 'Ad boş ola bilməz.'), 'error'); return; }

                if (!setButtonLoading(btnSaveProfile, true)) return;
                try {
                    const updated = await apiPut('user/profile', { name, lastName, email, phone });
                    // Refresh localStorage so navbar updates immediately
                    const stored = JSON.parse(localStorage.getItem('user') || '{}');
                    const merged = { ...stored, ...updated };
                    persistUser(merged);
                    renderCurrentUser(merged);
                    toast.show(t('profileSaved', 'Profil məlumatları yadda saxlanıldı!'), 'success');
                } catch (err) {
                    toast.show(err.message, 'error');
                } finally {
                    setButtonLoading(btnSaveProfile, false);
                }
            });
        }

        // ── 2FA Toggle (Enroll / Disable) → POST /api/auth/2fa/* ─
        const twoFactorCheckbox = document.getElementById('two_fa');
        if (twoFactorCheckbox) {
            twoFactorCheckbox.addEventListener('change', async () => {
                const isChecking = twoFactorCheckbox.checked;
                const stored = getStoredUser() || {};
                const currentStatus = Boolean(stored.twoFactorEnabled);

                if (isChecking === currentStatus) return;

                if (isChecking) {
                    const currentPassword = window.prompt('2FA-nı aktiv etmək üçün cari şifrənizi daxil edin:');
                    if (!currentPassword) {
                        twoFactorCheckbox.checked = false;
                        return;
                    }

                    try {
                        const enrollData = await apiPost('auth/2fa/enroll', { currentPassword });
                        const secret = enrollData.secret;
                        const promptMsg = `${enrollData.message || 'Authenticator tətbiqinizə açarı əlavə edin:'}\n\nAçar: ${secret}\n\nAuthenticator-dan aldığınız 6 rəqəmli təsdiq kodunu daxil edin:`;
                        const code = window.prompt(promptMsg);

                        if (!code) {
                            twoFactorCheckbox.checked = false;
                            toast.show('2FA quraşdırması ləğv edildi', 'warning');
                            return;
                        }

                        const confirmData = await apiPost('auth/2fa/confirm', { code: code.trim() });
                        stored.twoFactorEnabled = true;
                        persistUser(stored);
                        twoFactorCheckbox.checked = true;
                        toast.show(confirmData.message || '2FA aktiv edildi!', 'success');

                        if (confirmData.recoveryCodes && confirmData.recoveryCodes.length) {
                            window.alert('Bərpa kodlarınız (təhlükəsiz yerdə saxlayın):\n\n' + confirmData.recoveryCodes.join('\n'));
                        }
                    } catch (err) {
                        twoFactorCheckbox.checked = false;
                        toast.show(err.message || '2FA aktivləşdirilə bilmədi', 'error');
                    }
                } else {
                    const currentPassword = window.prompt('2FA-nı söndürmək üçün cari şifrənizi daxil edin:');
                    if (!currentPassword) {
                        twoFactorCheckbox.checked = true;
                        return;
                    }

                    const otpCode = window.prompt('Authenticator-dan 6 rəqəmli təsdiq kodunu (və ya bərpa kodunu) daxil edin:');
                    if (!otpCode) {
                        twoFactorCheckbox.checked = true;
                        return;
                    }

                    try {
                        const disableData = await apiPost('auth/2fa/disable', {
                            currentPassword,
                            otpCode: otpCode.trim()
                        });
                        stored.twoFactorEnabled = false;
                        persistUser(stored);
                        twoFactorCheckbox.checked = false;
                        toast.show(disableData.message || '2FA söndürüldü', 'info');
                    } catch (err) {
                        twoFactorCheckbox.checked = true;
                        toast.show(err.message || '2FA söndürülə bilmədi', 'error');
                    }
                }
            });
        }

        // ── Save Password → PUT /api/user/security ────────────
        const btnSaveSecurity = document.getElementById('btnSaveSecurity');
        if (btnSaveSecurity) {
            btnSaveSecurity.addEventListener('click', async () => {
                const oldPassword = document.getElementById('secOldPassword')?.value;
                const newPassword = document.getElementById('secNewPassword')?.value;

                if (!oldPassword && !newPassword) {
                    return;
                }

                if (!oldPassword) {
                    toast.show(t('currentPasswordRequired', 'Cari şifrəni daxil edin.'), 'error');
                    return;
                }
                if (!newPassword || newPassword.length < 6) {
                    toast.show(t('passwordMin', 'Şifrə ən azı 6 simvol olmalıdır.'), 'error');
                    return;
                }

                const body = { oldPassword, newPassword };

                if (!setButtonLoading(btnSaveSecurity, true)) return;
                try {
                    await apiPut('user/security', body);
                    // Clear password fields after success
                    if (document.getElementById('secOldPassword')) document.getElementById('secOldPassword').value = '';
                    if (document.getElementById('secNewPassword')) document.getElementById('secNewPassword').value = '';
                    toast.show(t('securitySaved', 'Təhlükəsizlik tənzimləmələri yadda saxlanıldı!'), 'success');
                } catch (err) {
                    toast.show(err.message, 'error');
                } finally {
                    setButtonLoading(btnSaveSecurity, false);
                }
            });
        }

        // ── Save Privacy Toggles → PUT /api/user/privacy ───────
        const btnSavePrivacy = document.getElementById('btnSavePrivacy');
        if (btnSavePrivacy) {
            btnSavePrivacy.addEventListener('click', async () => {
                const body = {
                    showPhone: document.getElementById('privacyShowPhone')?.checked ?? true,
                    allowMessages: document.getElementById('privacyAllowMessages')?.checked ?? true,
                    showOnlineStatus: document.getElementById('privacyShowOnline')?.checked ?? true
                };
                if (!setButtonLoading(btnSavePrivacy, true)) return;
                try {
                    await apiPut('user/privacy', body);
                    toast.show(t('privacySaved', 'Məxfilik tənzimləmələri yadda saxlanıldı!'), 'success');
                } catch (err) {
                    toast.show(err.message, 'error');
                } finally {
                    setButtonLoading(btnSavePrivacy, false);
                }
            });
        }

        // ── Freeze Account → POST /api/user/freeze ────────────
        const freezeBtn = document.querySelector('.btn-outline-warning');
        if (freezeBtn) {
            freezeBtn.addEventListener('click', async () => {
                if (!confirm(t('freezeConfirm', 'Hesabınızı dondurmaq istədiyinizdən əminsiniz? Bütün aktiv elanlarınız gizlədiləcək.'))) return;
                if (!setButtonLoading(freezeBtn, true)) return;
                try {
                    await apiPost('user/freeze');
                    toast.show(t('accountFrozen', 'Hesabınız donduruldu. Sistemdən çıxış edilir...'), 'warning', 2500);
                    setTimeout(() => {
                        ['token', 'user', 'mobilaz_current_user', 'adminToken', 'adminUser'].forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k); });
                        window.location.href = 'login.html';
                    }, 2500);
                } catch (err) {
                    toast.show(err.message, 'error');
                    setButtonLoading(freezeBtn, false);
                }
            });
        }

        // ── Delete Account → PRO Modal Flow (DELETE /api/user/delete) ─────────
        const deleteAccBtn = document.querySelector('.btn-outline-danger');
        const deleteModal = document.getElementById('deleteAccountModal');
        const passInput = document.getElementById('deleteConfirmPassword');
        const wordInput = document.getElementById('deleteConfirmWord');
        const reasonSelect = document.getElementById('deleteReasonSelect');
        const finalDeleteBtn = document.getElementById('btnFinalDeleteAccount');
        const closeDeleteBtn = document.getElementById('closeDeleteModalBtn');
        const cancelDeleteBtn = document.getElementById('cancelDeleteAccountBtn');
        const deleteBtnText = document.getElementById('deleteBtnText');
        let deleteCountdownTimer = null;

        function checkDeleteFormValidity() {
            if (!wordInput || !passInput || !finalDeleteBtn) return;
            const isWordMatch = wordInput.value.trim().toUpperCase() === 'HESABIMI SİL';
            const isPassFilled = passInput.value.trim().length > 0;
            if (isWordMatch && isPassFilled) {
                finalDeleteBtn.disabled = false;
                finalDeleteBtn.style.opacity = '1';
                finalDeleteBtn.style.cursor = 'pointer';
            } else {
                finalDeleteBtn.disabled = true;
                finalDeleteBtn.style.opacity = '0.45';
                finalDeleteBtn.style.cursor = 'not-allowed';
            }
        }

        function closeDeleteModal() {
            if (deleteCountdownTimer) {
                clearInterval(deleteCountdownTimer);
                deleteCountdownTimer = null;
            }
            if (deleteModal) {
                deleteModal.style.display = 'none';
                deleteModal.classList.remove('active');
            }
            if (passInput) passInput.value = '';
            if (wordInput) wordInput.value = '';
            if (deleteBtnText) deleteBtnText.textContent = 'Hesabı Həmişəlik Sil';
            checkDeleteFormValidity();
        }

        if (deleteAccBtn && deleteModal) {
            deleteAccBtn.addEventListener('click', () => {
                if (passInput) passInput.value = '';
                if (wordInput) wordInput.value = '';
                if (reasonSelect) reasonSelect.value = '';
                if (deleteBtnText) deleteBtnText.textContent = 'Hesabı Həmişəlik Sil';
                checkDeleteFormValidity();
                deleteModal.style.display = 'flex';
                deleteModal.classList.add('active');
                setTimeout(() => passInput?.focus(), 150);
            });

            if (closeDeleteBtn) closeDeleteBtn.addEventListener('click', closeDeleteModal);
            if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);

            deleteModal.addEventListener('click', (e) => {
                if (e.target === deleteModal) closeDeleteModal();
            });

            if (passInput) passInput.addEventListener('input', checkDeleteFormValidity);
            if (wordInput) wordInput.addEventListener('input', checkDeleteFormValidity);

            if (finalDeleteBtn) {
                finalDeleteBtn.addEventListener('click', async () => {
                    const password = passInput.value;
                    const confirmationText = wordInput.value.trim();
                    const reason = reasonSelect ? reasonSelect.value : '';

                    if (confirmationText.toUpperCase() !== 'HESABIMI SİL') {
                        toast.show('Təsdiq mətni düzgün deyil. "HESABIMI SİL" yazmalısınız.', 'warning');
                        return;
                    }
                    if (!password) {
                        toast.show('Cari şifrənizi daxil edin.', 'warning');
                        return;
                    }

                    // 3-second security countdown
                    let countdown = 3;
                    finalDeleteBtn.disabled = true;
                    finalDeleteBtn.style.cursor = 'wait';
                    if (deleteBtnText) deleteBtnText.textContent = `Təsdiqlənir (${countdown})...`;

                    deleteCountdownTimer = setInterval(async () => {
                        countdown--;
                        if (countdown > 0) {
                            if (deleteBtnText) deleteBtnText.textContent = `Təsdiqlənir (${countdown})...`;
                        } else {
                            clearInterval(deleteCountdownTimer);
                            deleteCountdownTimer = null;
                            if (deleteBtnText) deleteBtnText.textContent = 'Hesab silinir...';

                            try {
                                const result = await apiDelete('user/delete', {
                                    password,
                                    confirmationText,
                                    reason
                                });

                                toast.show(result.message || 'Hesabınız uğurla silindi. Yönləndirilirsiniz...', 'error', 3000);
                                closeDeleteModal();

                                setTimeout(() => {
                                    ['token', 'accessToken', 'authToken', 'jwt', 'user', 'mobilaz_current_user', 'mobilaz_user', 'adminToken', 'adminUser'].forEach(k => {
                                        try { localStorage.removeItem(k); } catch (e) { }
                                        try { sessionStorage.removeItem(k); } catch (e) { }
                                    });
                                    window.location.href = 'index.html';
                                }, 1800);
                            } catch (err) {
                                toast.show(err.message || 'Hesab silinərkən xəta baş verdi', 'error', 4000);
                                if (deleteBtnText) deleteBtnText.textContent = 'Hesabı Həmişəlik Sil';
                                checkDeleteFormValidity();
                            }
                        }
                    }, 1000);
                });
            }
        }

        // ── Social Accounts Connect & Disconnect ──────────────
        function openSocialConnectModal(provider) {
            const isGoogle = provider === 'google';
            const modalId = 'socialConnectModal';
            let modal = document.getElementById(modalId);
            if (!modal) {
                modal = document.createElement('div');
                modal.id = modalId;
                modal.className = 'social-connect-modal-backdrop';
                modal.style.cssText = `
                    display: none;
                    position: fixed;
                    top: 0; left: 0;
                    width: 100vw; height: 100vh;
                    background: rgba(0, 0, 0, 0.65);
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                    z-index: 100000;
                    justify-content: center;
                    align-items: center;
                    padding: 16px;
                    box-sizing: border-box;
                `;
                document.body.appendChild(modal);
            }

            const stored = (typeof getStoredUser === 'function' ? getStoredUser() : null) || JSON.parse(localStorage.getItem('user') || '{}');
            const defaultEmail = stored.email || '';
            const defaultName = stored.name || (stored.lastName ? `${stored.name} ${stored.lastName}` : '');

            const iconSvg = isGoogle
                ? `<svg viewBox="0 0 24 24" width="40" height="40" class="google-svg-logo">
                       <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                       <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                       <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                       <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                   </svg>`
                : `<svg viewBox="0 0 24 24" width="40" height="40" fill="#1877F2" class="facebook-svg-logo">
                       <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                   </svg>`;

            const titleText = isGoogle ? 'Google Hesabını Bağla' : 'Facebook Hesabını Bağla';
            const subtitleText = isGoogle
                ? 'Mobilim.az profilinizi Google hesabınıza bağlayaraq daha sürətli və təhlükəsiz giriş əldə edin.'
                : 'Mobilim.az profilinizi Facebook hesabınıza bağlayaraq daha sürətli və təhlükəsiz giriş əldə edin.';
            const submitBtnText = isGoogle ? 'Google Hesabını İndi Bağla' : 'Facebook Hesabını İndi Bağla';

            modal.innerHTML = `
                <div style="background:var(--cab-card-bg, #1a1a2e); color:var(--text-main, #fff); border:1px solid var(--cab-glass-border, rgba(255,255,255,0.1)); border-radius:20px; padding:28px 24px; width:100%; max-width:440px; box-shadow:0 25px 60px rgba(0,0,0,0.5); text-align:center; position:relative; animation:modalPopIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);">
                    <button type="button" id="closeSocialModalBtn" style="position:absolute; top:16px; right:16px; background:transparent; border:none; color:var(--text-muted, #888); font-size:18px; cursor:pointer; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; transition:0.2s;" title="Bağla">
                        <i class="fas fa-times"></i>
                    </button>
                    <div style="width:68px; height:68px; border-radius:50%; background:rgba(255,255,255,0.06); display:flex; align-items:center; justify-content:center; margin:0 auto 16px auto; box-shadow:0 4px 16px rgba(0,0,0,0.15);">
                        ${iconSvg}
                    </div>
                    <h3 style="margin:0 0 8px 0; font-size:1.35rem; font-weight:700; color:var(--text-main, #fff);">${titleText}</h3>
                    <p style="margin:0 0 20px 0; font-size:0.9rem; color:var(--text-muted, #aaa); line-height:1.5;">${subtitleText}</p>

                    <form id="socialConnectForm" style="display:flex; flex-direction:column; gap:14px; text-align:left;">
                        <div>
                            <label style="display:block; font-size:0.82rem; font-weight:600; margin-bottom:6px; color:var(--text-muted, #ccc);">
                                ${isGoogle ? 'Google Email Ünvanı' : 'Facebook Email və ya İstifadəçi Adı'}
                            </label>
                            <input type="email" id="socialConnectEmail" required value="${escapeHtml(defaultEmail)}" placeholder="${isGoogle ? 'adiniz@gmail.com' : 'adiniz@facebook.com'}"
                                   style="width:100%; padding:11px 14px; border:1px solid var(--cab-glass-border, rgba(255,255,255,0.15)); border-radius:10px; font-size:0.95rem; background:rgba(0,0,0,0.2); color:var(--text-main, #fff); box-sizing:border-box; outline:none;">
                        </div>
                        <div>
                            <label style="display:block; font-size:0.82rem; font-weight:600; margin-bottom:6px; color:var(--text-muted, #ccc);">
                                Ad və Soyad
                            </label>
                            <input type="text" id="socialConnectName" value="${escapeHtml(defaultName)}" placeholder="Adınız Soyadınız"
                                   style="width:100%; padding:11px 14px; border:1px solid var(--cab-glass-border, rgba(255,255,255,0.15)); border-radius:10px; font-size:0.95rem; background:rgba(0,0,0,0.2); color:var(--text-main, #fff); box-sizing:border-box; outline:none;">
                        </div>
                        <button type="submit" id="btnSubmitSocialConnect" class="btn-primary" style="margin-top:8px; width:100%; height:46px; border-radius:10px; font-weight:700; font-size:0.98rem; display:flex; align-items:center; justify-content:center; gap:8px;">
                            <span>${submitBtnText}</span>
                        </button>
                        <button type="button" id="btnCancelSocialConnect" style="background:none; border:none; color:var(--text-muted, #999); font-size:0.9rem; padding:8px; cursor:pointer; text-align:center;">
                            Ləğv et
                        </button>
                    </form>
                </div>
            `;

            modal.style.display = 'flex';

            const closeModal = () => { modal.style.display = 'none'; };
            document.getElementById('closeSocialModalBtn')?.addEventListener('click', closeModal);
            document.getElementById('btnCancelSocialConnect')?.addEventListener('click', closeModal);
            modal.onclick = (e) => { if (e.target === modal) closeModal(); };

            const form = document.getElementById('socialConnectForm');
            form.onsubmit = async (e) => {
                e.preventDefault();
                const email = document.getElementById('socialConnectEmail')?.value.trim();
                const name = document.getElementById('socialConnectName')?.value.trim();
                if (!email || !email.includes('@')) {
                    toast.show(t('invalidEmail', 'Düzgün email ünvanı daxil edin.'), 'error');
                    return;
                }

                const submitBtn = document.getElementById('btnSubmitSocialConnect');
                if (!setButtonLoading(submitBtn, true)) return;

                try {
                    const data = await apiPost('user/social-connect', {
                        provider,
                        email,
                        name: name || email.split('@')[0]
                    });

                    const updatedUser = data.user || data;
                    const storedU = JSON.parse(localStorage.getItem('user') || '{}');
                    const merged = { ...storedU, ...updatedUser };
                    persistUser(merged);
                    renderCurrentUser(merged);

                    toast.show(data.message || t('socialLinked', 'Hesab uğurla bağlandı!'), 'success');
                    closeModal();
                } catch (err) {
                    toast.show(err.message, 'error');
                } finally {
                    setButtonLoading(submitBtn, false);
                }
            };
        }

        // Delegate click for Google & Facebook Connect / Disconnect
        document.getElementById('panel-social')?.addEventListener('click', async (e) => {
            const btn = e.target.closest('#btnGoogleAction, #btnFacebookAction');
            if (!btn) return;

            const provider = btn.getAttribute('data-provider') || (btn.id === 'btnGoogleAction' ? 'google' : 'facebook');
            const action = btn.getAttribute('data-action') || 'connect';

            if (action === 'disconnect') {
                const providerName = provider === 'google' ? 'Google' : 'Facebook';
                if (!confirm(`${providerName} hesabını ayırmaq istədiyinizdən əminsiniz?`)) return;
                if (!setButtonLoading(btn, true)) return;
                try {
                    const data = await apiPost('user/social-disconnect', { provider });
                    const updatedUser = data.user || data;
                    const storedU = JSON.parse(localStorage.getItem('user') || '{}');
                    const merged = { ...storedU, ...updatedUser };
                    persistUser(merged);
                    renderCurrentUser(merged);
                    toast.show(data.message || `${providerName} hesabı ayrıldı.`, 'warning');
                } catch (err) {
                    toast.show(err.message, 'error');
                } finally {
                    setButtonLoading(btn, false);
                }
            } else {
                openSocialConnectModal(provider);
            }
        });

        // Initial render for social accounts from stored user
        const initStoredUser = (typeof getStoredUser === 'function' ? getStoredUser() : null) || JSON.parse(localStorage.getItem('user') || '{}');
        renderSocialConnections(initStoredUser);
    }

    let currentConversation = null;
    let cabinetSocket = null;
    let allCabinetConversations = [];

    function initCabinetSocket() {
        if (cabinetSocket) return cabinetSocket;
        const token = getToken();
        const storedUser = getStoredUser();
        const myId = storedUser ? (storedUser.id || storedUser._id) : '';

        if (typeof io !== 'function' || !token || !myId) return null;

        const socketUrl = (window.API_URL || resolveCabinetApi()).replace(/\/api\/?$/, '');
        try {
            cabinetSocket = io(socketUrl, {
                auth: { token }
            });

            cabinetSocket.on('connect', () => {
                cabinetSocket.emit('join_chat', myId);
            });

            cabinetSocket.on('receive_message', (msg) => {
                handleCabinetIncomingMessage(msg, myId);
            });
        } catch (err) {
            console.error('Socket init error in cabinet:', err);
        }
        return cabinetSocket;
    }

    function handleCabinetIncomingMessage(msg, myId) {
        const msgSenderId = msg.sender?._id || msg.sender;
        const msgAdId = msg.ad?._id || msg.ad;
        const isMine = msgSenderId === myId;

        // If current open conversation matches this message, append it
        if (currentConversation) {
            const curAdId = currentConversation._id?.ad || currentConversation.lastMessage?.ad?._id || currentConversation.lastMessage?.ad;
            const curOtherId = currentConversation._id?.other;

            if (msgAdId === curAdId && (msgSenderId === curOtherId || isMine)) {
                appendCabinetMessage(msg, isMine);
            }
        }

        // Update or reload conversations list to reflect last message and unread count
        loadConversations({ preserveSelection: true });
    }

    function appendCabinetMessage(msg, isMine) {
        const messagesArea = document.querySelector('.chat-messages');
        if (!messagesArea) return;

        // Clear empty state illustration if present
        if (messagesArea.querySelector('.fa-comments') || messagesArea.querySelector('.fa-spinner')) {
            messagesArea.innerHTML = '';
        }

        const bubble = document.createElement('div');
        bubble.className = `bubble ${isMine ? 'bubble-sent' : 'bubble-received'}`;

        let timeStr = '';
        if (msg.createdAt) {
            const date = new Date(msg.createdAt);
            if (!Number.isNaN(date.getTime())) {
                timeStr = date.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' });
            }
        }

        bubble.innerHTML = `
            <div class="bubble-content">${escapeHtml(msg.text || '')}</div>
            <div class="bubble-meta">
                ${timeStr ? `<span class="bubble-time">${escapeHtml(timeStr)}</span>` : ''}
                ${isMine ? '<i class="fas fa-check-double bubble-check"></i>' : ''}
            </div>
        `;

        messagesArea.appendChild(bubble);
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    async function openConversationInCabinet(conv) {
        currentConversation = conv;

        const chatContainer = document.querySelector('.chat-container');
        if (chatContainer) {
            chatContainer.classList.add('chat-open');
        }

        const ad = conv.lastMessage?.ad || {};
        const other = conv._id?.other;
        const otherUser = (conv.lastMessage?.sender?._id === other) ? conv.lastMessage?.sender : conv.lastMessage?.recipient;
        const otherName = otherUser ? (otherUser.name || otherUser.email || 'İstifadəçi') : 'İstifadəçi';
        const adTitle = ad.brand ? `${ad.brand} ${ad.modelName || ''}`.trim() : (conv.adTitle || 'Elan');
        const adPrice = ad.price ? `${Number(ad.price).toLocaleString('az-AZ')} AZN` : '';
        const adImages = Array.isArray(ad.images) ? ad.images : (ad.image ? [ad.image] : []);
        const rawAdImg = adImages.length > 0 ? adImages[0] : '';
        const adImgUrl = rawAdImg ? (rawAdImg.startsWith('http') || rawAdImg.startsWith('/') ? rawAdImg : `/${rawAdImg}`) : 'Photo/default-ad.svg';
        const adId = conv._id?.ad || ad._id;

        // Update header user info & avatar
        const headerName = document.querySelector('.chat-header-info h3');
        const headerAd = document.querySelector('.chat-header-info p');
        const headerAvatar = document.getElementById('chatHeaderAvatar');
        const statusDot = document.getElementById('chatUserStatusDot');
        if (headerName) headerName.textContent = otherName;
        if (headerAd) headerAd.innerHTML = `<i class="fas fa-tag"></i> <span>${escapeHtml(adTitle)}</span>`;
        if (headerAvatar) {
            headerAvatar.style.display = 'block';
            headerAvatar.innerHTML = window.getChatAvatarHtml ? window.getChatAvatarHtml(otherUser, 42) : '';
        }
        if (statusDot) {
            statusDot.style.display = 'inline-block';
        }

        // Update header ad preview widget
        const adWidget = document.getElementById('chatHeaderAdWidget');
        const adImgEl = document.getElementById('chatHeaderAdImg');
        const adTitleEl = document.getElementById('chatHeaderAdTitle');
        const adPriceEl = document.getElementById('chatHeaderAdPrice');
        const adLinkEl = document.getElementById('chatHeaderAdLink');

        if (adWidget) {
            if (adTitle && adTitle !== 'Elan') {
                adWidget.style.display = 'flex';
                if (adImgEl) adImgEl.src = adImgUrl;
                if (adTitleEl) adTitleEl.textContent = adTitle;
                if (adPriceEl) adPriceEl.textContent = adPrice;
                if (adLinkEl) {
                    if (adId) {
                        adLinkEl.href = `elan-detail.html?id=${adId}`;
                        adLinkEl.style.display = 'inline-flex';
                    } else {
                        adLinkEl.style.display = 'none';
                    }
                }
            } else {
                adWidget.style.display = 'none';
            }
        }

        // Show quick replies
        const quickReplies = document.getElementById('chatQuickReplies');
        if (quickReplies) {
            quickReplies.style.display = 'flex';
        }

        // Highlight active item in list
        document.querySelectorAll('.chat-list-item').forEach(el => {
            el.classList.remove('active');
            el.style.borderLeft = 'none';
        });
        const activeItem = document.querySelector(`.chat-list-item[data-ad-id="${conv._id?.ad}"][data-other-id="${other}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
            activeItem.style.borderLeft = '3px solid var(--airy-primary)';
            const unreadBadge = activeItem.querySelector('.unread-badge');
            if (unreadBadge) unreadBadge.remove();
        }

        // Load messages history
        const messagesArea = document.querySelector('.chat-messages');
        if (messagesArea) {
            messagesArea.innerHTML = '<div style="display:flex; justify-content:center; align-items:center; height:100%; color:var(--text-muted);"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
        }

        const token = getToken();
        const storedUser = getStoredUser();
        const myId = storedUser ? (storedUser.id || storedUser._id) : '';

        if (!adId || !other) return;

        try {
            const res = await fetch(`${API_BASE}/messages/${adId}?with=${other}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();

            if (messagesArea) {
                messagesArea.innerHTML = '';
                if (res.ok && Array.isArray(data.messages)) {
                    if (data.messages.length === 0) {
                        messagesArea.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:var(--text-muted); opacity:0.6;"><i class="fas fa-comments" style="font-size:48px; margin-bottom:10px;"></i><span>Hələ mesaj yoxdur. İlk mesajı siz yazın!</span></div>';
                    } else {
                        data.messages.forEach(m => {
                            const senderId = m.sender?._id || m.sender;
                            const isMine = senderId === myId;
                            appendCabinetMessage(m, isMine);
                        });
                    }
                } else {
                    messagesArea.innerHTML = '<div style="padding:20px; text-align:center; color:var(--text-muted);">Mesajlar yüklənmədi</div>';
                }
            }
        } catch (err) {
            console.error('Error loading thread:', err);
            if (messagesArea) {
                messagesArea.innerHTML = '<div style="padding:20px; text-align:center; color:var(--text-muted);">Tarixçə yüklənərkən xəta baş verdi</div>';
            }
        }
    }

    async function sendCabinetMessage() {
        const input = document.querySelector('.chat-input input');
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;

        if (!currentConversation) {
            toast.show(t('selectConversationFirst', 'Zəhmət olmasa əvvəlcə bir söhbət seçin'), 'warning');
            return;
        }

        const token = getToken();
        const storedUser = getStoredUser();
        const myId = storedUser ? (storedUser.id || storedUser._id) : '';
        const otherId = currentConversation._id?.other;
        const adId = currentConversation._id?.ad;

        if (!otherId || !adId) return;

        input.value = '';

        const socket = initCabinetSocket();
        let sentViaSocket = false;

        if (socket && socket.connected) {
            socket.emit('send_message', {
                sender: myId,
                recipient: otherId,
                ad: adId,
                text
            });
            sentViaSocket = true;
        } else {
            // HTTP fallback
            try {
                const res = await fetch(`${API_BASE}/messages`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        recipientId: otherId,
                        adId,
                        text
                    })
                });
                const data = await res.json();
                if (res.ok) {
                    appendCabinetMessage(data, true);
                } else {
                    toast.show(data.message || 'Mesaj göndərilmədi', 'error');
                }
            } catch (err) {
                console.error('Failed to send message via HTTP:', err);
                toast.show('Mesaj göndərilmədi', 'error');
            }
        }
    }

    function setupCabinetChatEvents() {
        const sendBtn = document.querySelector('.chat-input .btn-send');
        const chatInput = document.querySelector('.chat-input input');
        const searchInput = document.querySelector('.chat-search input');
        const chatBackBtn = document.getElementById('chatBackBtn');
        const messagesTabLink = document.querySelector('.tab-link[data-target="tab-messages"]');

        if (chatBackBtn) {
            chatBackBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const chatContainer = document.querySelector('.chat-container');
                if (chatContainer) {
                    chatContainer.classList.remove('chat-open');
                }
                currentConversation = null;
                document.querySelectorAll('.chat-list-item').forEach(el => {
                    el.classList.remove('active');
                    el.style.borderLeft = 'none';
                });
                const headerName = document.querySelector('.chat-header-info h3');
                const headerAd = document.querySelector('.chat-header-info p');
                const headerAvatar = document.getElementById('chatHeaderAvatar');
                const statusDot = document.getElementById('chatUserStatusDot');
                const adWidget = document.getElementById('chatHeaderAdWidget');
                if (headerAvatar) headerAvatar.style.display = 'none';
                if (statusDot) statusDot.style.display = 'none';
                if (adWidget) adWidget.style.display = 'none';
                if (headerName) headerName.textContent = 'İstifadəçi seçilməyib';
                if (headerAd) headerAd.innerHTML = '<i class="fas fa-info-circle"></i> <span data-translate="cab-select-msg">Söhbətə başlamaq üçün soldan mesaj seçin</span>';
                const messagesArea = document.querySelector('.chat-messages');
                if (messagesArea) {
                    messagesArea.innerHTML = '<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; opacity: 0.2;"><i class="fas fa-comments" style="font-size: 64px; margin-bottom: 20px;"></i></div>';
                }
            });
        }

        if (messagesTabLink) {
            messagesTabLink.addEventListener('click', () => {
                if (!currentConversation) {
                    const chatContainer = document.querySelector('.chat-container');
                    if (chatContainer) {
                        chatContainer.classList.remove('chat-open');
                    }
                }
            });
        }

        if (sendBtn) {
            sendBtn.addEventListener('click', (e) => {
                e.preventDefault();
                sendCabinetMessage();
            });
        }

        if (chatInput) {
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    sendCabinetMessage();
                }
            });
        }

        // Quick reply suggestion chips
        const quickRepliesWrap = document.getElementById('chatQuickReplies');
        if (quickRepliesWrap) {
            quickRepliesWrap.addEventListener('click', (e) => {
                const chip = e.target.closest('.quick-chip');
                if (!chip) return;
                const msg = chip.getAttribute('data-msg');
                if (chatInput && msg) {
                    chatInput.value = msg;
                    chatInput.focus();
                }
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                const query = searchInput.value.trim().toLowerCase();
                const items = document.querySelectorAll('.chat-list .chat-list-item');
                let visibleCount = 0;

                items.forEach(item => {
                    const text = (item.textContent || '').toLowerCase();
                    if (!query || text.includes(query)) {
                        item.style.display = 'block';
                        visibleCount++;
                    } else {
                        item.style.display = 'none';
                    }
                });

                const noResultMsg = document.getElementById('chat-search-no-result');
                if (visibleCount === 0 && query) {
                    if (!noResultMsg) {
                        const noRes = document.createElement('div');
                        noRes.id = 'chat-search-no-result';
                        noRes.style.cssText = 'padding: 20px; font-size: 13px; text-align: center; color: var(--text-muted);';
                        noRes.textContent = 'Axtarışa uyğun söhbət tapılmadı.';
                        document.querySelector('.chat-list')?.appendChild(noRes);
                    }
                } else if (noResultMsg) {
                    noResultMsg.remove();
                }
            });
        }
    }

    async function loadConversations(options = {}) {
        const chatList = document.querySelector('.chat-list');
        if (!chatList) return;

        if (!options.preserveSelection) {
            chatList.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> Yüklənir...</div>';
        }

        try {
            const response = await fetch(`${API_BASE}/messages/conversations`, {
                headers: { 'Authorization': `Bearer ${getToken()}` }
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Söhbətlər yüklənmədi');
            }

            const conversations = Array.isArray(data.conversations)
                ? data.conversations
                : [];
            allCabinetConversations = conversations;

            chatList.innerHTML = '';

            if (conversations.length === 0) {
                chatList.innerHTML = '<div class="empty-state" style="padding: 20px; font-size: 14px; text-align: center; color: var(--text-muted);"><span data-translate="cab-msg-empty">Mesaj qutunuz boşdur.</span></div>';
                return;
            }

            conversations.forEach(conv => {
                const ad = conv.lastMessage?.ad || {};
                const other = conv._id?.other;
                const otherUser = (conv.lastMessage?.sender?._id === other) ? conv.lastMessage?.sender : conv.lastMessage?.recipient;

                const otherName = otherUser ? (otherUser.name || otherUser.email || 'İstifadəçi') : 'İstifadəçi';
                const adTitle = ad.brand ? `${ad.brand} ${ad.modelName || ''}` : (conv.adTitle || 'Elan');

                const item = document.createElement('div');
                item.className = 'chat-list-item cab-glass';
                item.setAttribute('data-ad-id', conv._id?.ad || '');
                item.setAttribute('data-other-id', other || '');

                const isSelected = currentConversation && (currentConversation._id?.ad === conv._id?.ad) && (currentConversation._id?.other === other);
                if (isSelected) {
                    item.classList.add('active');
                }

                const avatarHtml = window.getChatAvatarHtml ? window.getChatAvatarHtml(otherUser, 46) : '';

                let timeLabel = '';
                if (conv.lastMessage?.createdAt) {
                    const d = new Date(conv.lastMessage.createdAt);
                    if (!isNaN(d.getTime())) {
                        const now = new Date();
                        const isToday = d.toDateString() === now.toDateString();
                        timeLabel = isToday ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
                    }
                }

                item.innerHTML = `
                    <div style="display: flex; gap: 12px; align-items: center;">
                        ${avatarHtml}
                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px;">
                                <div style="font-weight: 600; font-size: 14px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(otherName)}</div>
                                ${timeLabel ? `<span style="font-size: 11px; color: var(--text-muted); margin-left: 6px; flex-shrink: 0;">${escapeHtml(timeLabel)}</span>` : ''}
                            </div>
                            <div style="font-size: 12px; color: var(--airy-primary, #a78bfa); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 3px; display: flex; align-items: center; gap: 4px;">
                                <i class="fas fa-tag" style="font-size: 10px;"></i>
                                <span>${escapeHtml(adTitle)}</span>
                            </div>
                            <div style="font-size: 13px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(conv.lastMessage?.text || '')}</div>
                        </div>
                        ${conv.unread > 0 ? `<div class="unread-badge" style="background: var(--airy-primary, #6e56cf); color: white; font-size: 11px; font-weight: bold; padding: 2px 7px; border-radius: 12px; flex-shrink: 0;">${conv.unread}</div>` : ''}
                    </div>
                `;

                item.addEventListener('click', () => {
                    openConversationInCabinet(conv);
                });

                chatList.appendChild(item);
            });

            initCabinetSocket();

        } catch (error) {
            console.error('Error fetching conversations:', error);
            chatList.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted);">Xəta baş verdi</div>';
        }
    }

    function initTopUpModal() {
        const modal = document.getElementById('topUpModal');
        const closeBtn = document.getElementById('closeTopUpModalBtn');
        const submitBtn = document.getElementById('btnSubmitTopUp');
        const customInput = document.getElementById('customTopUpAmount');
        const overlay = document.getElementById('topUpRedirectOverlay');
        const refreshBtn = document.getElementById('refreshTransactionsBtn');

        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                refreshBtn.disabled = true;
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Yenilənir...';
                loadTransactions(true).finally(() => {
                    refreshBtn.disabled = false;
                    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Yenilə';
                });
            });
        }

        if (!modal) return;

        let currentPaymentAttemptKey = null;
        function getIdempotencyKey() {
            if (!currentPaymentAttemptKey) {
                currentPaymentAttemptKey = (typeof crypto !== 'undefined' && crypto.randomUUID)
                    ? crypto.randomUUID()
                    : (`topup-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
            }
            return currentPaymentAttemptKey;
        }

        window.openTopUpModal = function () {
            currentPaymentAttemptKey = null;
            modal.style.display = 'flex';
            modal.classList.add('active');
            if (customInput) customInput.focus();
        };

        window.closeTopUpModal = function () {
            modal.style.display = 'none';
            modal.classList.remove('active');
        };

        if (closeBtn) {
            closeBtn.addEventListener('click', window.closeTopUpModal);
        }

        modal.addEventListener('click', (e) => {
            if (e.target === modal) window.closeTopUpModal();
        });

        // Preset amount buttons (5, 10, 20, 50 AZN)
        document.querySelectorAll('.topup-presets .btn-preset').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.topup-presets .btn-preset').forEach((b) => {
                    b.classList.remove('active');
                    b.style.border = '1px solid var(--border-color, #334155)';
                    b.style.background = 'transparent';
                });
                btn.classList.add('active');
                btn.style.border = '1px solid #10b981';
                btn.style.background = 'rgba(16,185,129,0.12)';
                if (customInput) customInput.value = btn.getAttribute('data-amount') || '5';
            });
        });

        if (customInput) {
            customInput.addEventListener('input', () => {
                const val = customInput.value;
                document.querySelectorAll('.topup-presets .btn-preset').forEach((b) => {
                    const isMatch = b.getAttribute('data-amount') === val;
                    b.classList.toggle('active', isMatch);
                    b.style.border = isMatch ? '1px solid #10b981' : '1px solid var(--border-color, #334155)';
                    b.style.background = isMatch ? 'rgba(16,185,129,0.12)' : 'transparent';
                });
            });
        }

        if (submitBtn) {
            submitBtn.addEventListener('click', async () => {
                if (submitBtn.disabled) return;

                const amount = parseFloat(customInput?.value || 0);
                if (!amount || isNaN(amount) || amount < 1 || amount > 10000) {
                    currentPaymentAttemptKey = null;
                    toast.show('Zəhmət olmasa 1 - 10,000 AZN arası məbləğ daxil edin', 'warning');
                    return;
                }

                const token = getToken();
                if (!token) {
                    currentPaymentAttemptKey = null;
                    toast.show('Zəhmət olmasa hesabınıza daxil olun', 'warning');
                    return;
                }

                submitBtn.disabled = true;
                const originalBtnHtml = submitBtn.innerHTML;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Keçid edilir...';

                window.closeTopUpModal();
                if (overlay) {
                    overlay.style.display = 'flex';
                }

                try {
                    let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
                    let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
                    if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                        try { csrfToken = await window.fetchCsrfToken(); signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || ''; } catch (e) { }
                    }

                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    };
                    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
                    if (signedCsrf) headers['X-CSRF-Signed-Token'] = signedCsrf;

                    const idempotencyKey = getIdempotencyKey();
                    const response = await fetch(`${API_BASE}/wallet/topup`, {
                        method: 'POST',
                        credentials: 'include',
                        headers,
                        body: JSON.stringify({ amount, currency: 'AZN', idempotencyKey })
                    });

                    const _text3 = await response.text();
                    let data;
                    try { data = JSON.parse(_text3); } catch { throw new Error('Server xətası, zəhmət olmasa yenidən cəhd edin'); }
                    if (!response.ok) {
                        currentPaymentAttemptKey = null;
                        throw new Error(data.message || 'Ödəniş sessiyası yaradılmadı');
                    }

                    currentPaymentAttemptKey = null;
                    const checkoutUrl = data.checkoutUrl || data.paymentUrl || data.hostedUrl;
                    if (checkoutUrl) {
                        window.location.href = checkoutUrl;
                    } else {
                        throw new Error('Ödəniş sisteminə keçid linki tapılmadı');
                    }
                } catch (err) {
                    if (overlay) overlay.style.display = 'none';
                    toast.show(err.message || 'Xəta baş verdi', 'error');
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHtml;
                }
            });
        }
    }

    function initCashOutModal() {
        const modal = document.getElementById('cashOutModal');
        const form = document.getElementById('cashOutForm');
        const amountInput = document.getElementById('cashOutAmount');
        const methodInput = document.getElementById('cashOutMethod');
        const detailsInput = document.getElementById('cashOutDetails');
        const detailsLabel = document.getElementById('cashOutDetailsLabel');
        const detailsHint = document.getElementById('cashOutDetailsHint');
        const submitBtn = document.getElementById('confirmCashOutBtn');
        if (!modal || !form || !amountInput || !methodInput || !detailsInput || !submitBtn) return;

        let activeAttempt = null;

        function openCashOutModal() {
            const user = (typeof getStoredUser === 'function' ? getStoredUser() : null) || {};
            const bal = typeof user.walletBalance === 'number' ? user.walletBalance : parseFloat(user.walletBalance || 0);
            if (amountInput) {
                amountInput.max = bal > 0 ? bal.toFixed(2) : '5000';
            }
            modal.style.display = 'flex';
            modal.classList.add('active');
            amountInput.focus();
        }

        function closeCashOutModal() {
            if (submitBtn.disabled) return;
            modal.style.display = 'none';
            modal.classList.remove('active');
            (document.getElementById('cashOutBtn') || document.getElementById('billingCashOutBtn'))?.focus();
        }

        async function confirmCashOut(event) {
            event?.preventDefault();
            if (submitBtn.disabled) return;
            if (!form.reportValidity()) return;

            const amount = Number(amountInput.value);
            const destination = methodInput.value;
            const accountHolderDetails = detailsInput.value.trim();
            if (!Number.isFinite(amount) || amount < 1 || amount > 5000) {
                toast.show('Çıxarış məbləği 1–5,000 AZN arasında olmalıdır.', 'warning');
                return;
            }

            if (destination === 'bank_account') {
                const normalizedIban = accountHolderDetails.replace(/\s+/g, '').toUpperCase();
                if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(normalizedIban)) {
                    toast.show('Düzgün IBAN daxil edin (15–34 simvol).', 'warning');
                    detailsInput.focus();
                    return;
                }
            } else {
                const compactDetails = accountHolderDetails.replace(/[\s-]/g, '');
                if (/\b(cvv|cvc|pin)\b/i.test(accountHolderDetails) || /^\d{13,19}$/.test(compactDetails) || /\b\d{13,19}\b/.test(compactDetails)) {
                    toast.show('Kart nömrəsi, CVV/CVC və ya PIN daxil etməyin; yalnız tokenləşdirilmiş payout məlumatı qəbul edilir.', 'warning');
                    detailsInput.focus();
                    return;
                }
            }

            const fingerprint = JSON.stringify({
                amount: Number(amount.toFixed(2)),
                destination,
                details: destination === 'bank_account'
                    ? accountHolderDetails.replace(/\s+/g, '').toUpperCase()
                    : accountHolderDetails
            });
            if (!activeAttempt || activeAttempt.fingerprint !== fingerprint) {
                const idempotencyKey = (typeof crypto !== 'undefined' && crypto.randomUUID)
                    ? crypto.randomUUID()
                    : `cashout-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                activeAttempt = { fingerprint, idempotencyKey };
            }

            const token = getToken();
            if (!token) {
                toast.show('Çıxarış sorğusu üçün hesabınıza daxil olun.', 'warning');
                return;
            }

            submitBtn.disabled = true;
            const originalButtonHtml = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Göndərilir...';
            try {
                let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
                let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
                if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
                    try {
                        csrfToken = await window.fetchCsrfToken();
                        signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';
                    } catch (_) { }
                }

                const headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'X-Idempotency-Key': activeAttempt.idempotencyKey
                };
                if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
                if (signedCsrf) headers['X-CSRF-Signed-Token'] = signedCsrf;

                const response = await fetch(`${API_BASE}/wallet/cash-out`, {
                    method: 'POST',
                    credentials: 'include',
                    headers,
                    body: JSON.stringify({
                        amount,
                        destination,
                        accountHolderDetails: destination === 'bank_account'
                            ? accountHolderDetails.replace(/\s+/g, '').toUpperCase()
                            : accountHolderDetails,
                        idempotencyKey: activeAttempt.idempotencyKey
                    })
                });

                const _cashOutText = await response.text();
                let data;
                try {
                    data = JSON.parse(_cashOutText);
                } catch {
                    throw new Error('Server xətası, zəhmət olmasa yenidən cəhd edin');
                }
                if (!response.ok) throw new Error(data.message || 'Çıxarış sorğusu göndərilmədi.');

                activeAttempt = null;
                toast.show(data.message || 'Çıxarış sorğusu göndərildi.', 'success');
                form.reset();
                submitBtn.disabled = false;
                closeCashOutModal();
                if (typeof loadWallet === 'function') {
                    try { loadWallet(); } catch (_) { }
                }
                loadTransactions(true);
                hydrateCurrentUser();
            } catch (error) {
                toast.show(error.message || 'Çıxarış sorğusu göndərilərkən xəta baş verdi.', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalButtonHtml;
            }
        }

        window.openCashOutModal = openCashOutModal;
        window.confirmCashOut = confirmCashOut;
        document.getElementById('cashOutBtn')?.addEventListener('click', openCashOutModal);
        document.getElementById('billingCashOutBtn')?.addEventListener('click', openCashOutModal);
        document.getElementById('closeCashOutModalBtn')?.addEventListener('click', closeCashOutModal);
        document.getElementById('cancelCashOutBtn')?.addEventListener('click', closeCashOutModal);
        modal.addEventListener('click', (event) => {
            if (event.target === modal) closeCashOutModal();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal.classList.contains('active')) closeCashOutModal();
        });
        methodInput.addEventListener('change', () => {
            const isBankAccount = methodInput.value === 'bank_account';
            detailsLabel.textContent = isBankAccount ? 'IBAN' : 'Tokenləşdirilmiş payout məlumatı';
            detailsInput.placeholder = isBankAccount ? 'AZ00 XXXX 0000 0000 0000 0000 0000' : 'Provayderin tokenləşdirilmiş payout identifikatoru';
            detailsInput.autocapitalize = isBankAccount ? 'characters' : 'off';
            detailsHint.textContent = isBankAccount
                ? 'IBAN boşluqsuz 15–34 simvol olmalıdır. Sorğu təsdiq üçün göndəriləcək.'
                : 'Kart nömrəsi, CVV/CVC və ya PIN daxil etməyin. Yalnız tokenləşdirilmiş məlumat qəbul edilir.';
            detailsInput.value = '';
        });
        form.addEventListener('submit', confirmCashOut);
    }

    async function checkPaymentReturn() {
        const urlParams = new URLSearchParams(window.location.search);
        const payment = urlParams.get('payment');
        const sessionId = urlParams.get('sessionId') || urlParams.get('paymentId');
        const errorReason = urlParams.get('reason') || urlParams.get('error');

        if (payment === 'success' || sessionId) {
            if (sessionId) {
                try {
                    const token = window.getToken ? window.getToken() : localStorage.getItem('token');
                    const API_BASE = window.API_URL || resolveCabinetApi();
                    const res = await fetch(`${API_BASE}/wallet/payment-session/${encodeURIComponent(sessionId)}`, {
                        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.status === 'completed' || data.status === 'paid') {
                            toast.show('Ödəniş uğurlu oldu! Balansınız artırıldı.', 'success');
                        } else if (data.status === 'pending' || data.status === 'processing') {
                            toast.show('Ödəniş təsdiqi gözlənilir. Balansınız qısa zamanda yenilənəcək.', 'warning');
                        } else {
                            toast.show('Ödəniş baş tutmadı və ya ləğv edildi.', 'error');
                        }
                    } else {
                        toast.show('Ödəniş statusu təsdiqlənmədi.', 'warning');
                    }
                } catch (e) {
                    toast.show('Ödəniş statusu yoxlanıla bilmədi, cabinet-i yeniləyin', 'warning');
                }
            } else {
                toast.show('Ödəniş sessiyası tapılmadı.', 'warning');
            }
            loadTransactions(true);
            try {
                const cleanUrl = window.location.pathname + window.location.hash;
                window.history.replaceState({}, document.title, cleanUrl);
            } catch (e) { }
        } else if (payment === 'failed' || errorReason) {
            toast.show('Ödəniş baş tutmadı və ya ləğv edildi.', 'warning');
            try {
                const cleanUrl = window.location.pathname + window.location.hash;
                window.history.replaceState({}, document.title, cleanUrl);
            } catch (e) { }
        }
    }

    bindFilterPills();
    bindMyAdActions();
    bindBillingPanel();
    bindStaticButtons();
    setupCabinetChatEvents();
    loadConversations();
    renderBillingPanel(getStoredUser() || {});
    initTopUpModal();
    initCashOutModal();
    checkPaymentReturn();
    hydrateCurrentUser();
    loadMyAds();

    document.addEventListener('mobilaz:languagechange', () => {
        const storedUser = getStoredUser();
        if (storedUser) {
            renderCurrentUser(storedUser);
        }
        renderBillingPanel(storedUser || {});
        loadMyAds();
        updateTotal();
    });
});

let currentPromoAdId = null;
let selectedPkg = 'Urgent';

const prices = {
    Urgent: 3.0,
    VIP: 5.0,
    Premium: 10.0
};

window.openPromotionModal = function (adId) {
    currentPromoAdId = adId;
    const modal = document.getElementById('promotionModal');
    if (modal) {
        modal.classList.add('active');
        selectPackage('Urgent');

        const bonusSec = document.getElementById('promoBonusSection');
        const bumpRow = document.getElementById('promoBonusBumpRow');
        const vipRow = document.getElementById('promoBonusVipRow');
        const bumpCountEl = document.getElementById('modalBonusBumpCount');
        const vipCountEl = document.getElementById('modalBonusVipCount');

        const hasBumps = Number(userReferralBumps || 0) > 0;
        const hasVips = Number(userReferralVips || 0) > 0;

        if (bonusSec) {
            if (hasBumps || hasVips) {
                bonusSec.style.display = 'block';
                if (bumpRow) bumpRow.style.display = hasBumps ? 'flex' : 'none';
                if (bumpCountEl) bumpCountEl.textContent = userReferralBumps;
                if (vipRow) vipRow.style.display = hasVips ? 'flex' : 'none';
                if (vipCountEl) vipCountEl.textContent = userReferralVips;
            } else {
                bonusSec.style.display = 'none';
            }
        }
    }
};

window.quickBumpAd = async function (adId) {
    if (!adId) return;
    if (userReferralBumps < 1) {
        const t = window.toast || { show: (m) => alert(m) };
        t.show('Balansınızda "İrəli çək" bonusu yoxdur', 'error');
        return;
    }

    if (!confirm('Bu elanı 1 ədəd pulsuz "İrəli çək" bonusu ilə ən ön sıraya çəkmək istəyirsiniz?')) {
        return;
    }

    const token = typeof getToken === 'function' ? getToken() : (localStorage.getItem('token') || sessionStorage.getItem('token'));
    if (!token) return;

    try {
        const base = window.API_URL || window.API_BASE || resolveCabinetApi();
        let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
        if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
            try { csrfToken = await window.fetchCsrfToken(); } catch (_) {}
        }

        const res = await fetch(`${base}/ads/${encodeURIComponent(adId)}/use-bonus`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
            },
            body: JSON.stringify({ bonusType: 'bump' })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Bonus tətbiq edilə bilmədi');

        if (data.referralBumps !== undefined) userReferralBumps = data.referralBumps;
        else userReferralBumps = Math.max(0, userReferralBumps - 1);

        const bumpsEl = document.getElementById('referralBumpsValue');
        if (bumpsEl) bumpsEl.textContent = userReferralBumps;

        const t = window.toast || { show: (m) => alert(m) };
        t.show(data.message || 'Elanınız uğurla irəli çəkildi! 🚀', 'success');

        if (typeof loadMyAds === 'function') await loadMyAds();
        if (typeof fetchReferralStats === 'function') await fetchReferralStats();
    } catch (err) {
        const t = window.toast || { show: (m) => alert(m) };
        t.show(err.message || 'Xəta baş verdi', 'error');
    }
};

window.useReferralBonusOnModal = async function (bonusType) {
    if (!currentPromoAdId) return;

    const token = typeof getToken === 'function' ? getToken() : (localStorage.getItem('token') || sessionStorage.getItem('token'));
    if (!token) return;

    const btnId = bonusType === 'vip' ? 'btnModalUseVipBonus' : 'btnModalUseBumpBonus';
    const btn = document.getElementById(btnId);
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Gözləyin...';
    }

    try {
        const base = window.API_URL || window.API_BASE || resolveCabinetApi();
        let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
        if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
            try { csrfToken = await window.fetchCsrfToken(); } catch (_) {}
        }

        const res = await fetch(`${base}/ads/${encodeURIComponent(currentPromoAdId)}/use-bonus`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
            },
            body: JSON.stringify({ bonusType })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Bonus tətbiq edilə bilmədi');

        if (data.referralBumps !== undefined) userReferralBumps = data.referralBumps;
        if (data.referralVips !== undefined) userReferralVips = data.referralVips;

        const bumpsEl = document.getElementById('referralBumpsValue');
        if (bumpsEl) bumpsEl.textContent = userReferralBumps;
        const vipsEl = document.getElementById('referralVipsValue');
        if (vipsEl) vipsEl.textContent = userReferralVips;

        const t = window.toast || { show: (m) => alert(m) };
        t.show(data.message || 'Bonus uğurla tətbiq edildi!', 'success');

        window.closePromotionModal();

        if (typeof loadMyAds === 'function') await loadMyAds();
        if (typeof fetchReferralStats === 'function') await fetchReferralStats();
    } catch (err) {
        const t = window.toast || { show: (m) => alert(m) };
        t.show(err.message || 'Xəta baş verdi', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = bonusType === 'vip'
                ? '<i class="fas fa-crown"></i> 1 Həftəlik VIP Et'
                : '<i class="fas fa-rocket"></i> İrəli Çək';
        }
    }
};

window.closePromotionModal = function () {
    const modal = document.getElementById('promotionModal');
    if (modal) modal.classList.remove('active');
};

window.selectPackage = function (pkg) {
    selectedPkg = pkg;

    document.querySelectorAll('.promo-pkg-card').forEach((card) => {
        const input = card.querySelector('input');
        if (input) input.checked = (input.value === pkg);
    });

    const btnText = document.getElementById('promoRequestBtnText');
    if (btnText) {
        btnText.textContent = `Adminə ${pkg === 'Premium' ? 'PRO' : pkg} Sorğusu Göndər`;
    }

    updateTotal();
};

window.submitPromotionRequestToAdmin = async function () {
    if (!currentPromoAdId) {
        if (typeof window.showToast === 'function') window.showToast('Elan seçilməyib', 'error');
        return;
    }
    const token = typeof getToken === 'function' ? getToken() : (localStorage.getItem('token') || sessionStorage.getItem('token'));
    if (!token) {
        if (typeof window.showToast === 'function') window.showToast('Zəhmət olmasa daxil olun', 'error');
        return;
    }

    const btn = document.getElementById('btnRequestPromoAdmin');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Göndərilir...';
    }

    try {
        const promoType = selectedPkg === 'Premium' ? 'PRO' : (selectedPkg || 'VIP');
        const apiBase = window.API_URL || window.API_BASE || (window.location && window.location.origin ? `${window.location.origin}/api` : 'http://localhost:5000/api');

        let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
        if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
            try { csrfToken = await window.fetchCsrfToken(); } catch (_) { }
        }

        const res = await fetch(`${apiBase.replace(/\/+$/, '')}/ads/${encodeURIComponent(currentPromoAdId)}/request-promotion`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
            },
            body: JSON.stringify({ promotionType: promoType })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Sorğu göndərilə bilmədi');

        if (typeof window.showToast === 'function') {
            window.showToast(data.message || `${promoType} sorğunuz adminə göndərildi!`, 'success');
        } else {
            alert(data.message || `${promoType} sorğunuz adminə göndərildi!`);
        }

        window.closePromotionModal();
        if (typeof loadMyAds === 'function') {
            await loadMyAds();
        }
    } catch (err) {
        if (typeof window.showToast === 'function') {
            window.showToast(err.message, 'error');
        } else {
            alert(err.message);
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i class="fas fa-crown" style="color: #f59e0b;"></i> <span id="promoRequestBtnText">Adminə ${selectedPkg === 'Premium' ? 'PRO' : (selectedPkg || 'VIP')} Sorğusu Göndər</span>`;
        }
    }
};

window.updateTotal = function () {
    let price = prices[selectedPkg] || 0;
    const finalPriceElem = document.getElementById('finalPrice');
    if (finalPriceElem) finalPriceElem.innerText = price.toFixed(2) + ' AZN';
};

window.confirmPromotion = async function () {
    const t = window.toast || { show: (message, type) => alert(message) };
    if (!currentPromoAdId) {
        t.show('Xəta: Elan seçilməyib', 'error');
        return;
    }

    // Double-click guard: if button is already disabled, a request is in-flight
    const payBtn = document.getElementById('btnPayPromo');
    if (payBtn && payBtn.disabled) return;

    const token = typeof getAuthToken === 'function'
        ? getAuthToken()
        : (window.getAuthToken ? window.getAuthToken() : (typeof getToken === 'function' ? getToken() : (sessionStorage.getItem('token') || localStorage.getItem('token'))));
    if (!token) {
        t.show('Lütfən daxil olun', 'error');
        return;
    }

    if (payBtn) {
        payBtn.disabled = true;
        payBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Gözləyin...';
    }

    try {
        const base = window.API_URL || window.API_BASE || resolveCabinetApi();

        // Idempotency key to prevent duplicate charges on retry/double-click
        const idempotencyKey = `promo-${Date.now()}-${currentPromoAdId}`;

        // Retrieve CSRF token from memory or storage
        let csrfToken = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken') || '';
        let signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || '';

        if (!csrfToken && typeof window.fetchCsrfToken === 'function') {
            try {
                csrfToken = await window.fetchCsrfToken();
                signedCsrf = window.CSRF_SIGNED_TOKEN || localStorage.getItem('csrfSignedToken') || '';
            } catch (e) {
                console.warn('CSRF token fetch warning:', e);
            }
        }

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
        if (csrfToken) {
            headers['X-CSRF-Token'] = csrfToken;
        }
        if (signedCsrf) {
            headers['X-CSRF-Signed-Token'] = signedCsrf;
        }

        let response = await fetch(`${base}/listings/${encodeURIComponent(currentPromoAdId)}/boost`, {
            method: 'POST',
            credentials: 'include',
            headers,
            body: JSON.stringify({ promotionType: selectedPkg, idempotencyKey })
        }).catch(() => null);
        if (!response || !response.ok) {
            response = await fetch(`${base}/ads/${encodeURIComponent(currentPromoAdId)}/boost`, {
                method: 'POST',
                credentials: 'include',
                headers,
                body: JSON.stringify({ promotionType: selectedPkg, idempotencyKey })
            });
        }

        const data = await response.json();

        if (!response.ok) {
            let errMsg = data.message || 'Ödəniş uğursuz oldu';
            if (data.required !== undefined && data.current !== undefined) {
                errMsg = `Balans kifayət deyil. Lazım olan: ${data.required} AZN, Balansınız: ${data.current} AZN`;
            }
            throw new Error(errMsg);
        }

        t.show(data.message || `${selectedPkg} uğurla aktivləşdirildi!`, 'success');
        window.closePromotionModal();

        // Update stored user wallet balance
        if (data.walletBalance !== undefined) {
            const rawUser = localStorage.getItem('user') || localStorage.getItem('mobilaz_current_user');
            if (rawUser) {
                try {
                    const userObj = JSON.parse(rawUser);
                    userObj.walletBalance = data.walletBalance;
                    localStorage.setItem('user', JSON.stringify(userObj));
                    localStorage.setItem('mobilaz_current_user', JSON.stringify(userObj));
                } catch (e) {
                    console.error('Error updating stored user balance:', e);
                }
            }
        }

        // Re-hydrate user profile & reload my ads
        if (typeof hydrateCurrentUser === 'function') {
            hydrateCurrentUser();
        }
        if (typeof loadMyAds === 'function') {
            loadMyAds();
        }
    } catch (error) {
        t.show(error.message || 'Ödəniş zamanı xəta baş verdi', 'error');
    } finally {
        if (payBtn) {
            payBtn.disabled = false;
            payBtn.innerHTML = '<i class="fas fa-check-circle"></i> <span data-translate="mon-pay-btn">Ödəniş et</span>';
        }
    }
};

// Referal linkini kopyalayır (müasir Clipboard API + köhnə brauzerlər üçün fallback)
window.copyReferralLink = async function () {
    const linkInput = document.getElementById('referralLink');
    const link = (linkInput && linkInput.value) || currentReferralLink;
    const tErr = window.toast || { show: (m) => alert(m) };
    if (!link || link.endsWith('/ref/...')) {
        tErr.show('Link hələ yüklənməyib, bir az sonra yenidən cəhd edin.', 'error');
        return;
    }

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(link);
        } else {
            linkInput.focus();
            linkInput.select();
            linkInput.setSelectionRange(0, 999999);
            document.execCommand('copy');
        }
    } catch (_) {
        linkInput.focus();
        linkInput.select();
        linkInput.setSelectionRange(0, 999999);
        document.execCommand('copy');
    }

    const copyBtn = document.getElementById('btnCopyReferral') || document.querySelector('.btn-copy');
    if (copyBtn) {
        const originalHtml = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check"></i> <span>Kopyalandı!</span>';
        copyBtn.style.background = 'linear-gradient(135deg, #059669, #047857)';
        setTimeout(() => {
            copyBtn.innerHTML = originalHtml;
            copyBtn.style.background = '';
        }, 2000);
    }

    const t = window.toast || { show: (message) => alert(message) };
    const translate = window.cabinetT || ((key, fallback) => fallback);
    t.show(translate('copySuccess', 'Link kopyalandı!'), 'success');
};

// Linkə klikləyəndə yeni tabda açılır
window.openReferralLink = function () {
    const link = currentReferralLink || (document.getElementById('referralLink') || {}).value;
    if (!link || link.endsWith('/ref/...')) return;
    window.open(link, '_blank', 'noopener');
};

// WhatsApp / Telegram vasitəsilə paylaşma
window.shareReferral = function (platform) {
    const link = currentReferralLink || (document.getElementById('referralLink') || {}).value;
    const tErr = window.toast || { show: (m) => alert(m) };
    if (!link || link.endsWith('/ref/...')) {
        tErr.show('Link hələ yüklənməyib, bir az sonra yenidən cəhd edin.', 'error');
        return;
    }
    const text = 'Mobilim.az-da elan yerləşdir, dəvət linki ilə bonus qazan!';
    let url;
    if (platform === 'whatsapp') {
        url = `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`;
    } else if (platform === 'telegram') {
        url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
    } else {
        return;
    }
    window.open(url, '_blank', 'noopener');
};

/* ══════════════════════════════════════════════════════════════════
   KREDIT BALANS WIDGET + KALKULYATOR + KREDIT XİDMƏTLƏRİ MODALI
   (subscriptionCredits → permanentCredits qaydası ilə xərclənir)
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const apiBase = () => (window.API_URL || window.API_BASE ||
    (window.location && window.location.origin ? `${window.location.origin}/api` : 'http://localhost:5000/api')).replace(/\/+$/, '');
  const authHeaders = () => {
    const token = window.getToken ? window.getToken() : (localStorage.getItem('token') || localStorage.getItem('accessToken') || '');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // ── Balans göstər: "12 yanar (18 gün) + 5 daimi" ──────────────────
  window.renderCreditsWidget = function (credits) {
    const wrap = document.getElementById('creditsWidget');
    if (!wrap || !credits) return;

    const textEl = document.getElementById('creditsBalanceText');
    if (textEl) {
      textEl.textContent = `${credits.subscription} yanar (${credits.daysLeft} gün) + ${credits.permanent} daimi`;
    }

    // Expiry progress bar: abunəlik periodu 30 gündür
    const barFill = document.getElementById('creditsExpiryBarFill');
    if (barFill) {
      const pct = Math.min(100, Math.max(0, Math.round((credits.daysLeft / 30) * 100)));
      barFill.style.width = pct + '%';
      barFill.style.background = pct > 50 ? 'linear-gradient(90deg,#10b981,#34d399)'
        : (pct > 20 ? 'linear-gradient(90deg,#f59e0b,#fbbf24)' : 'linear-gradient(90deg,#ef4444,#f87171)');
    }

    const legend = document.getElementById('creditsLegendText');
    if (legend) {
      legend.textContent = credits.expiresAtFormatted
        ? `Abunəlik kreditləri ${credits.expiresAtFormatted}-da yanır · Bitəndə 30%-i (maks 5) daimi balansa keçir`
        : 'Abunəlik krediti yoxdur · Daimi kreditlər heç vaxt yanmır';
    }
  };

  async function loadCredits() {
    try {
      const res = await fetch(`${apiBase()}/wallet/balance`, { credentials: 'include', headers: authHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      if (data.credits) {
        const c = data.credits;
        c.expiresAtFormatted = c.subscriptionExpiresAt
          ? new Date(c.subscriptionExpiresAt).toLocaleDateString('az-AZ', { day: '2-digit', month: 'short' })
          : '';
        window.renderCreditsWidget(c);
        window.__creditBalance = c;
      }
    } catch (_) { /* sessiya yoxdur */ }
  }

  // ── Kalkulyator: "Neçə elan? Neçə VIP?" → paket tövsiyəsi ─────────
  function initCalculator() {
    const btn = document.getElementById('calcBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const ads = Math.max(0, parseInt(document.getElementById('calcAds')?.value, 10) || 0);
      const vips = Math.max(0, parseInt(document.getElementById('calcVip')?.value, 10) || 0);

      // Ehtiyac: hər elan üçün ~1 Flash Boost (1k) + hər VIP vitrini 7 gün = 4k + ehtiyat 10%
      const needed = Math.ceil((ads * 1 + vips * 4) * 1.1);

      let rec, reason;
      if (needed <= 12) { rec = 'MINI'; reason = `12 kredit — ehtiyacınız ~${needed} krediti ödəyir.`; }
      else if (needed <= 30) { rec = 'PLUS'; reason = `30 kredit — ehtiyacınız ~${needed} krediti ödəyir. 1 kredit cəmi 0.90 AZN — Ən sərfəli!`; }
      else { rec = 'MAX'; reason = `70 kredit — ayda ~${needed} kredit ehtiyacınız üçün ən sərfəli (1 kredit = 0.71 AZN).`; }

      const out = document.getElementById('calcResult');
      if (out) {
        out.style.display = 'block';
        out.innerHTML = `Təxmini ehtiyac: <b>${needed} kredit/ay</b> → Tövsiyə: <b>${rec}</b> paketi. <small>${reason}</small>`;
      }
    });
  }

  // ── Kredit xidmətləri modalı ──────────────────────────────────────
  const SERVICES = [
    { key: 'FLASH_BOOST', icon: 'fas fa-bolt', credits: 1, label: 'Flash Boost', desc: '3 gün / 3 irəli çəkmə' },
    { key: 'URGENT_SALE', icon: 'fas fa-fire', credits: 2, label: 'Təcili Satış', desc: '3 gün nişan' },
    { key: 'VIP_SHOWCASE_3', icon: 'fas fa-crown', credits: 2, label: 'VIP Vitrini', desc: '3 gün' },
    { key: 'VIP_SHOWCASE_7', icon: 'fas fa-crown', credits: 4, label: 'VIP Vitrini', desc: '7 gün' },
    { key: 'SMART_BOOST', icon: 'fas fa-brain', credits: 2, label: 'Smart Boost', desc: 'AI optimal saat' },
    { key: 'DOMINANCE_24H', icon: 'fas fa-trophy', credits: 5, label: 'Dominance', desc: '24h Top 3' }
  ];

  function ensureModal() {
    let m = document.getElementById('creditServiceModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'creditServiceModal';
    m.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = `
      <div style="background:var(--bg-secondary,#111827);color:var(--text-primary,#f3f4f6);border-radius:18px;max-width:560px;width:100%;max-height:86vh;overflow:auto;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <h3 style="margin:0;font-size:18px;"><i class="fas fa-rocket"></i> Kredit xidmətləri</h3>
          <button type="button" id="csClose" style="background:none;border:none;color:var(--text-secondary,#94a3b8);font-size:20px;cursor:pointer;">&times;</button>
        </div>
        <div style="font-size:13px;color:var(--text-secondary,#94a3b8);margin-bottom:12px;" id="csBalance"></div>
        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:6px;">Elan seçin:</label>
        <select id="csAdSelect" style="width:100%;padding:11px;border-radius:10px;border:1px solid var(--border-color,#374151);background:var(--bg-primary,#0b0f19);color:inherit;margin-bottom:14px;"></select>
        <div id="csList" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;"></div>
        <div id="csMsg" style="margin-top:12px;font-size:13px;color:var(--text-secondary,#94a3b8);"></div>
      </div>`;
    document.body.appendChild(m);

    m.querySelector('#csClose').addEventListener('click', () => { m.style.display = 'none'; });
    m.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    return m;
  }

  async function getCsrfToken() {
    try {
      const res = await fetch(`${apiBase()}/auth/csrf-token`, { credentials: 'include' });
      const d = await res.json();
      return { token: d.csrfToken, signed: d.signedToken };
    } catch (_) { return { token: '', signed: '' }; }
  }

  async function openServicesModal() {
    const m = ensureModal();
    m.style.display = 'flex';
    const select = m.querySelector('#csAdSelect');
    const list = m.querySelector('#csList');
    const msg = m.querySelector('#csMsg');
    msg.textContent = 'Yüklənir...';
    list.innerHTML = '';

    try {
      const balance = window.__creditBalance;
      if (balance) m.querySelector('#csBalance').textContent =
        `Balans: ${balance.subscription} yanar (${balance.daysLeft} gün) + ${balance.permanent} daimi`;

      const adsRes = await fetch(`${apiBase()}/credits/my-active-ads`, { credentials: 'include', headers: authHeaders() });
      const adsData = await adsRes.json();
      select.innerHTML = '';
      (adsData.ads || []).forEach((a) => {
        const o = document.createElement('option');
        o.value = a._id;
        o.textContent = `${a.title} — ${a.price} ₼ (${a.city})${a.hasActiveCampaign ? ' — 🔥 aktiv kampaniya' : ''}`;
        o.disabled = Boolean(a.hasActiveCampaign);
        select.appendChild(o);
      });
      if (!(adsData.ads || []).length) {
        const o = document.createElement('option');
        o.textContent = 'Aktiv elanınız yoxdur';
        o.disabled = true;
        select.appendChild(o);
      }

      list.innerHTML = SERVICES.map((s) => `
        <button type="button" data-key="${s.key}" style="text-align:left;padding:12px;border-radius:12px;border:1px solid var(--border-color,#374151);background:var(--bg-primary,#0b0f19);color:inherit;cursor:pointer;">
          <div style="font-weight:700;font-size:13px;"><i class="${s.icon}" style="color:#a78bfa;margin-right:6px;"></i>${s.label}</div>
          <div style="font-size:11px;color:var(--text-secondary,#94a3b8);margin-top:3px;">${s.desc}</div>
          <div style="margin-top:6px;font-size:12px;font-weight:700;color:#10b981;">${s.credits} kredit</div>
        </button>
      `).join('');

      list.querySelectorAll('button[data-key]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const adId = select.value;
          if (!adId || select.selectedOptions[0]?.disabled) { msg.textContent = 'Əvvəlcə aktiv elan seçin.'; return; }
          const key = btn.dataset.key;
          const svc = SERVICES.find((s) => s.key === key);
          if (!window.confirm(`"${svc.label}" xidməti üçün ${svc.credits} kredit istifadə olunacaq. Davam edilsin?`)) return;
          msg.textContent = 'Göndərilir...';
          const csrf = await getCsrfToken();
          const res = await fetch(`${apiBase()}/credits/ads/${adId}/activate`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders(),
              'X-CSRF-Token': csrf.token,
              'X-CSRF-Signed': csrf.signed,
              Origin: window.location.origin
            },
            body: JSON.stringify({ serviceKey: key })
          });
          const data = await res.json().catch(() => ({}));
          msg.textContent = data.message || (res.ok ? 'Aktivləşdirildi!' : 'Xəta baş verdi.');
          if (res.ok && data.balance) window.renderCreditsWidget({ ...data.balance, expiresAtFormatted: data.balance.subscriptionExpiresAt ? new Date(data.balance.subscriptionExpiresAt).toLocaleDateString('az-AZ', { day: '2-digit', month: 'short' }) : '' });
          if (res.ok) openServicesModal(); // siyahını yenilə (aktiv kampaniya olanlar disable olur)
        });
      });
    } catch (e) {
      msg.textContent = 'Xəta: ' + e.message;
    }
  }

  // ── "Son Aktivlik": REAL məlumatlar (/api/user/activity) ─────────────
  const ACTIVITY_I18N = {
    AZ: {
      referralTitle: 'Referal Bonusu',
      referralDesc: (n) => `Dostunuz ${n} qeydiyyatdan keçdiyi üçün 1 günlük "İrəli çəkmə" bonusu qazandınız.`,
      loginTitle: 'Sistem Girişi',
      loginDescDevice: (d) => `Hesabınıza yeni giriş: ${d}`,
      loginDescPrivate: 'Hesabınıza yeni cihazdan giriş aşkarlandı',
      viewsTitle: 'Elan Baxışları',
      viewsDesc: (n) => `Elanlarınıza son 7 gündə ${n} nəfər baxıb.`,
      empty: 'Hələ ki aktivlik yoxdur. Elan yerləşdirəndə burada görəcəksiniz.',
      viewAll: 'Hamısına bax',
      viewLess: 'Daha az göstər',
      loading: 'Yüklənir...'
    },
    ENG: {
      referralTitle: 'Referral Bonus',
      referralDesc: (n) => `Your friend ${n} signed up — you earned a 1-day "Bump Up" bonus.`,
      loginTitle: 'System Login',
      loginDescDevice: (d) => `New login to your account: ${d}`,
      loginDescPrivate: 'A new device signed in to your account',
      viewsTitle: 'Ad Views',
      viewsDesc: (n) => `Your listings received ${n} views in the last 7 days.`,
      empty: 'No activity yet. It will appear here once you post a listing.',
      viewAll: 'View all',
      viewLess: 'Show less',
      loading: 'Loading...'
    },
    RUS: {
      referralTitle: 'Реферальный Бонус',
      referralDesc: (n) => `Ваш друг ${n} зарегистрировался — вы получили бонус «Поднять объявление» на 1 день.`,
      loginTitle: 'Вход в систему',
      loginDescDevice: (d) => `Новый вход в ваш аккаунт: ${d}`,
      loginDescPrivate: 'В ваш аккаунт выполнен вход с нового устройства',
      viewsTitle: 'Просмотры',
      viewsDesc: (n) => `Ваши объявления просмотрели ${n} раз за последние 7 дней.`,
      empty: 'Активности пока нет. Она появится здесь после размещения объявления.',
      viewAll: 'Показать все',
      viewLess: 'Показать меньше',
      loading: 'Загрузка...'
    }
  };

  function activityLang() {
    const l = (localStorage.getItem('lang') || 'AZ').toUpperCase();
    return ACTIVITY_I18N[l] || ACTIVITY_I18N.AZ;
  }

  function activityRelativeTime(dateStr) {
    const then = new Date(dateStr).getTime();
    if (!then || Number.isNaN(then)) return '';
    const diff = Date.now() - then;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'indi';
    if (mins < 60) return `${mins} dəq əvvəl`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} saat əvvəl`;
    const days = Math.floor(hours / 24);
    if (days === 1) {
      const d = new Date(then);
      return `Dünən ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    if (days < 30) return `${days} gün əvvəl`;
    const d = new Date(then);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  }

  const ACTIVITY_ICONS = {
    referral: '🎁',
    login: '🔐',
    views: '👀',
    promo: '🚀',
    system: '⚙️',
    wallet: '💰',
    message: '💬',
    default: '📌'
  };

  function isPrivateIp(ip) {
    return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1|localhost)/i.test(String(ip || ''));
  }

  function maskPublicIp(ip) {
    // Son hissəni gizlət (məxfilik): 88.99.12.x
    const parts = String(ip).split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
    return '';
  }

  function parseDevice(userAgent) {
    const ua = String(userAgent || '');
    const browser = /Edg\//.test(ua) ? 'Edge'
      : /OPR\/|Opera/.test(ua) ? 'Opera'
      : /Firefox\//.test(ua) ? 'Firefox'
      : /Chrome\//.test(ua) ? 'Chrome'
      : /Safari\//.test(ua) ? 'Safari'
      : null;
    const os = /Windows/.test(ua) ? 'Windows'
      : /Android/.test(ua) ? 'Android'
      : /iPhone|iPad|iOS/.test(ua) ? 'iOS'
      : /Mac OS X/.test(ua) ? 'macOS'
      : /Linux/.test(ua) ? 'Linux'
      : null;
    return [browser, os].filter(Boolean).join(', ');
  }

  function activityItem({ icon, title, desc, time, success }) {
    return `<div class="timeline-item${success ? ' success' : ''}">
        <div class="timeline-dot"></div>
        <div class="timeline-content">
            <h4>${icon} ${title}</h4>
            <p>${desc}</p>
            <span class="timeline-time">${time}</span>
        </div>
    </div>`;
  }

  async function loadActivity() {
    const feed = document.getElementById('activityFeed');
    if (!feed) return;
    const t = activityLang();
    const token = getToken();
    if (!token) { feed.innerHTML = ''; return; }
    try {
      const API = resolveCabinetApi();
      const res = await fetch(`${API}/user/activity`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) { feed.innerHTML = ''; return; }
      const data = await res.json();

      const items = [];
      // 1) Real bildirişlər (bonus, kampaniya, sistem) — DB-dən
      (data.notifications || []).forEach((n) => {
        const icon = ACTIVITY_ICONS[n.type] || ACTIVITY_ICONS.default;
        const success = n.type === 'referral' || n.type === 'promo';
        items.push({
          createdAt: n.createdAt,
          html: activityItem({ icon, title: n.title || 'Bildiriş', desc: n.body || '', time: activityRelativeTime(n.createdAt), success })
        });
      });
      // 2) Real referallar — "Hasan Ə." fake deyil, DB-dən ad + real tarix
      (data.referrals || []).forEach((r) => {
        const name = [r.name, r.lastName].filter(Boolean).join(' ').trim() || 'Dostunuz';
        items.push({
          createdAt: r.createdAt,
          html: activityItem({ icon: ACTIVITY_ICONS.referral, title: t.referralTitle, desc: t.referralDesc(name), time: activityRelativeTime(r.createdAt), success: true })
        });
      });
      // 3) Real giriş tarixçəsi — fake 192.168.1.1 YOXDUR: private IP gizlədilir, cihaz göstərilir
      (data.logins || []).forEach((l) => {
        const device = parseDevice(l.userAgent);
        let desc;
        if (l.city) desc = t.loginDescDevice(l.city);
        else if (l.ip && !isPrivateIp(l.ip)) desc = t.loginDescDevice(maskPublicIp(l.ip) || device || 'internet');
        else desc = device ? t.loginDescDevice(device) : t.loginDescPrivate;
        items.push({
          createdAt: l.at,
          html: activityItem({ icon: ACTIVITY_ICONS.login, title: t.loginTitle, desc, time: activityRelativeTime(l.at) })
        });
      });
      // 4) Real elan baxışları (son 7 gün, AdView kolleksiyasından)
      if (data.adViews7d && data.adViews7d.count > 0) {
        items.push({
          createdAt: new Date().toISOString(),
          html: activityItem({ icon: ACTIVITY_ICONS.views, title: t.viewsTitle, desc: t.viewsDesc(data.adViews7d.count), time: activityRelativeTime(data.adViews7d.since) })
        });
      }

      // Real tarixə görə sırala
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      if (items.length === 0) {
        feed.innerHTML = `<div class="activity-empty" style="text-align:center; color:#9ca3af; padding:18px 8px; font-size:.9rem;">
            <div style="font-size:1.8rem; margin-bottom:6px;">🌱</div>${t.empty}
        </div>`;
        const toggle = document.getElementById('activityToggle');
        if (toggle) toggle.style.display = 'none';
        return;
      }

      const MAX_VISIBLE = 5;
      const renderItems = (all) => items.slice(0, all ? items.length : MAX_VISIBLE).map((i) => i.html).join('');
      feed.innerHTML = renderItems(false);

      const toggle = document.getElementById('activityToggle');
      if (toggle) {
        if (items.length > MAX_VISIBLE) {
          toggle.style.display = 'inline-block';
          toggle.textContent = t.viewAll;
          let expanded = false;
          toggle.onclick = () => {
            expanded = !expanded;
            feed.innerHTML = renderItems(expanded);
            toggle.textContent = expanded ? t.viewLess : t.viewAll;
          };
        } else {
          toggle.style.display = 'none';
        }
      }
    } catch (e) {
      console.warn('[cabinet] activity yüklənmədi:', e.message);
      feed.innerHTML = '';
    }
  }

  function init() {
    initCalculator();
    const btn = document.getElementById('creditsServicesBtn');
    if (btn) btn.addEventListener('click', openServicesModal);
    loadCredits();
    setInterval(loadCredits, 60000);
    loadActivity();
    // Dil dəyişəndə feed-i yeni dildə yenidən qur
    document.addEventListener('mobilaz:languagechange', loadActivity);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
