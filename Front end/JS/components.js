const currentYear = new Date().getFullYear();

const headerTemplate = `
<header>
    <div class="container">
      <a href="index.html" class="logo">
        <span class="mobil-logo">Mobilim<span>.az</span></span>
      </a>

      <button class="hamburger" id="hamburgerBtn" aria-label="Menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>

      <div class="header-right">
        <nav class="menu">
          <ul>
            <li class="contact-dropdown" data-translate="Contact">
              <a href="#footer-contact"><i class="fa-solid fa-phone"></i> Əlaqə</a>
              <div class="contact-menu">
                <a href="https://www.instagram.com/mobilimaz/" target="_blank"><i class="fab fa-instagram"></i> Instagram</a>
                <a href="https://www.tiktok.com/@mobilimaz" target="_blank"><i class="fab fa-tiktok"></i> TikTok</a>
                <a href="https://wa.me/994703638808" target="_blank"><i class="fab fa-whatsapp"></i> WhatsApp</a>
                <a href="mailto:info@mobilim.az"><i class="fas fa-envelope"></i> Email</a>
              </div>
            </li>
            <li class="About" data-translate="About">
              <a href="about.html"><i class="fas fa-info-circle"></i> Haqqımızda</a>
            </li>
            <li class="Stores nav-stores-item" data-translate="Stores">
              <a href="stores.html" class="nav-stores-link" aria-label="Mağazalar (tezliklə)">
                <i class="fas fa-store-alt nav-stores-icon"></i>
                <span class="nav-stores-title">Mağazalar</span>
                <span class="nav-soon-badge">
                  <span class="nav-soon-dot"></span>
                  <span class="nav-soon-text">tezliklə</span>
                </span>
              </a>
              <div class="nav-stores-tooltip" role="tooltip" onclick="window.location.href='stores.html'">
                <div class="tooltip-header"><i class="fas fa-clock"></i> Tezliklə Xidmətinizdə</div>
                <div class="tooltip-desc">Rəsmi mağaza profilləri və korporativ vitrinlər tezliklə istifadəyə veriləcək.</div>
                <a href="stores.html" class="tooltip-cta">Ətraflı məlumat üçün klikləyin <i class="fas fa-arrow-right"></i></a>
              </div>
            </li>
            <li class="Favorite" data-translate="Favorite">
              <a href="favorite.html"><i class="fas fa-heart"></i> Seçimlər</a>
            </li>
          </ul>
        </nav>
        <div class="button-container">
          <a href="login.html" class="login-btn" data-translate="login-btn">
            <i class="fas fa-sign-in-alt"></i> Giriş
          </a>
          <a href="signup.html" class="register-btn" data-translate="register-btn">
            <i class="fas fa-user-plus"></i> Qeydiyyat
          </a>
        </div>
        <div class="theme-lang-container">
          <button class="theme-toggle" id="themeToggle" aria-label="Toggle Dark Mode">
            <i class="fas fa-moon"></i>
          </button>
          <button class="language-selector">
            <i class="fas fa-globe"></i>
            <span id="current-lang" data-translate="language-selector">AZ</span>
          </button>
        </div>
      </div>
    </div>
  </header>
`;

const footerTemplate = `
<footer class="site-footer">
    <div class="footer-container">
      <div class="footer-column">
        <h3><span class="useful-links" data-translate="useful-links">Faydalı Linklər</span></h3>
        <ul>
          <li><a href="faq.html"><span class="faq" data-translate="faq">Tez-tez verilən suallar</span></a></li>
          <li><a href="mobi.html"><span class="mobi-link" data-translate="mobi-assistant">Mobi — AI köməkçi</span> <span style="color:#a78bfa;font-size:11px;font-weight:700;">24/7</span></a></li>
          <li><a href="rules.html"><span class="rules-safety" data-translate="rules-safety">Qaydalar və
                Təhlükəsizlik</span></a>
          </li>
          <li><a href="rules.html#posting-rules"><span class="posting-rules" data-translate="posting-rules">Elan
                yerləşdirmə
                qaydaları</span></a></li>
          <li><a href="privacy.html"><span class="privacy-policy" data-translate="privacy-policy">Məxfilik
                siyasəti</span></a></li>
        </ul>
      </div>
      <div class="footer-column" id="footer-contact">
        <h3 class="contact" data-translate="contact">Əlaqə</h3>
        <ul>
          <li><a href="tel:+994703638808"><i class="fas fa-phone"></i> +994 70 363 88 08</a></li>
          <li><a href="mailto:info@mobilim.az"><i class="fas fa-envelope"></i> info@mobilim.az</a></li>
        </ul>
        <div class="social-icons">
          <a href="https://wa.me/994703638808" target="_blank" rel="noopener noreferrer" class="social whatsapp" title="WhatsApp" aria-label="WhatsApp">
            <i class="fab fa-whatsapp"></i>
          </a>
          <a href="https://www.instagram.com/mobilimaz/" target="_blank" rel="noopener noreferrer" class="social instagram" title="Instagram" aria-label="Instagram">
            <i class="fab fa-instagram"></i>
          </a>
          <a href="https://www.tiktok.com/@mobilimaz" target="_blank" rel="noopener noreferrer" class="social tiktok" title="TikTok" aria-label="TikTok">
            <i class="fab fa-tiktok"></i>
          </a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; ${currentYear} Mobilim.az. Bütün hüquqlar qorunur.</p>
    </div>
  </footer>
`;

function setupContactNavigation() {
  document.querySelectorAll('.contact-dropdown > a').forEach(link => {
    const href = link.getAttribute('href');
    if (!href || href === '' || href === '#') {
      link.setAttribute('href', '#footer-contact');
    }
    if (!link.dataset.contactNavAttached) {
      link.dataset.contactNavAttached = 'true';
      link.addEventListener('click', (e) => {
        const target = document.getElementById('footer-contact');
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, null, '#footer-contact');
          }
        } else {
          window.location.href = 'index.html#footer-contact';
        }
      });
    }
  });
}

/* ═══════════════════════════════════════════════
   Universal Header & Component I18N Dictionary
═══════════════════════════════════════════════ */
const COMPONENT_I18N = {
  AZ: {
    "language-selector": "AZ",
    "Contact": "Əlaqə",
    "About": "Haqqımızda",
    "Stores": "Mağazalar",
    "StoresSoon": "tezliklə",
    "Favorite": "Seçimlər",
    "login-btn": "Giriş",
    "register-btn": "Qeydiyyat",
    "admin-panel": "Admin Panel",
    "useful-links": "Faydalı Linklər",
    "faq": "Tez-tez verilən suallar",
    "mobi-assistant": "Mobi — AI köməkçi",
    "rules-safety": "Qaydalar və Təhlükəsizlik",
    "posting-rules": "Elan yerləşdirmə qaydaları",
    "privacy-policy": "Məxfilik siyasəti",
    "contact": "Əlaqə",
    "stores-tooltip-title": "Tezliklə Xidmətinizdə",
    "stores-tooltip-desc": "Rəsmi mağaza profilləri və korporativ vitrinlər tezliklə istifadəyə veriləcək.",
    "stores-tooltip-cta": "Ətraflı məlumat üçün klikləyin",
    "theme-toggle-dark": "Qaranlıq rejimə keç",
    "theme-toggle-light": "İşıqlı rejimə keç",
    "packages-title": "Satıcı Paketləri - Mobilim.az",
    "pkg-hero-chip": "Satıcı Paketləri",
    "pkg-hero-title": "Mobilim.az Satıcı Paketləri",
    "pkg-hero-desc": "Mağazalar bölməsi hazırda aktiv olmadığı üçün bütün üstünlüklər və reklam xidmətləri Satıcı Paketləri çərçivəsində təqdim olunur. Elanlarınızı önə çıxarın və çevik reklam kreditləri ilə satışlarınızı sürətləndirin.",
    "pkg-badge-30days": "30 Günlük Qüvvədəlik",
    "pkg-badge-credits": "Reklam Krediti Sistemi",
    "pkg-badge-slots": "Hazır Saat Rejimləri",
    "pkg-badge-analytics": "Dəqiq və Şəffaf Analitika",
    "pkg-sec-tag": "Aktiv Paketlər",
    "pkg-sec-title": "Fəaliyyətinizə Uyğun Satıcı Paketini Seçin",
    "pkg-sec-desc": "Bütün paketlər alış tarixindən başlayaraq 30 gün qüvvədə qalır. 90 günlük seçim yoxdur.",
    "pkg-choose-mini": "Satıcı Mini Seç",
    "pkg-choose-plus": "Satıcı Plus Seç",
    "pkg-choose-max": "Satıcı Max Seç",
    "pkg-credit-title": "Reklam Krediti Sistemi Necə İşləyir?",
    "pkg-vip-title": "VIP Bölməsi — “Seçilmiş Telefonlar” Vitrininin Qaydaları",
    "pkg-rules-title": "Paket və Reklam Xidməti Qaydaları",
    "stores-badge": "ÇOX YAXINDA • TEZLİKLƏ",
    "stores-title": "Rəsmi Mağazalar Vitrini Tezliklə Xidmətinizdə!",
    "stores-desc": "Mobil cihazlar, aksesuarlar və texnologiya brendləri üçün vahid rəsmi satış vitrini və korporativ mağaza profilləri hazırlanır.",
    "stores-search-placeholder": "Axtarış sistemi mağazaların rəsmi açılışı ilə aktiv olacaq...",
    "stores-search-pill": "Axtarış Tezliklə",
    "stores-early-btn": "Mağaza Açılışı üçün İlkin Müraciət",
    "stores-early-badge": "Tezliklə",
    "stores-features-badge": "NƏLƏR GÖZLƏNİLİR?",
    "stores-features-heading": "Mobilim.az Mağazalar Platformasının Üstünlükləri"
  },
  ENG: {
    "language-selector": "ENG",
    "Contact": "Contact",
    "About": "About",
    "Stores": "Stores",
    "StoresSoon": "soon",
    "Favorite": "Favorites",
    "login-btn": "Sign In",
    "register-btn": "Register",
    "admin-panel": "Admin Panel",
    "useful-links": "Useful Links",
    "faq": "FAQ",
    "mobi-assistant": "Mobi — AI Assistant",
    "rules-safety": "Rules & Safety",
    "posting-rules": "Posting Rules",
    "privacy-policy": "Privacy Policy",
    "contact": "Contact",
    "stores-tooltip-title": "Coming Soon",
    "stores-tooltip-desc": "Official store profiles and corporate showcases will be available soon.",
    "stores-tooltip-cta": "Click for more details",
    "theme-toggle-dark": "Switch to Dark Mode",
    "theme-toggle-light": "Switch to Light Mode",
    "packages-title": "Seller Packages - Mobilim.az",
    "pkg-hero-chip": "Seller Packages",
    "pkg-hero-title": "Mobilim.az Seller Packages",
    "pkg-hero-desc": "Since the stores section is currently not active, all privileges and advertising services are provided within Seller Packages. Boost your listings and accelerate sales with flexible ad credits.",
    "pkg-badge-30days": "30-Day Validity",
    "pkg-badge-credits": "Ad Credits System",
    "pkg-badge-slots": "Ready Time Slots",
    "pkg-badge-analytics": "Transparent Analytics",
    "pkg-sec-tag": "Active Packages",
    "pkg-sec-title": "Choose the Seller Package That Fits Your Business",
    "pkg-sec-desc": "All packages are valid for 30 days from purchase. 90-day option is not available.",
    "pkg-choose-mini": "Choose Mini",
    "pkg-choose-plus": "Choose Plus",
    "pkg-choose-max": "Choose Max",
    "pkg-credit-title": "How Does the Ad Credits System Work?",
    "pkg-vip-title": "VIP Showcase — Rules for 'Featured Phones'",
    "pkg-rules-title": "Package & Advertising Rules",
    "stores-badge": "COMING VERY SOON",
    "stores-title": "Official Stores Showcase Coming Soon!",
    "stores-desc": "A unified official showcase and corporate store profiles for mobile devices, accessories, and tech brands are being prepared.",
    "stores-search-placeholder": "Search will be activated with the official store launch...",
    "stores-search-pill": "Search Coming Soon",
    "stores-early-btn": "Early Application for Store Opening",
    "stores-early-badge": "Soon",
    "stores-features-badge": "WHAT TO EXPECT?",
    "stores-features-heading": "Advantages of the Mobilim.az Stores Platform"
  },
  RUS: {
    "language-selector": "РУС",
    "Contact": "Контакты",
    "About": "О нас",
    "Stores": "Магазины",
    "StoresSoon": "скоро",
    "Favorite": "Избранное",
    "login-btn": "Вход",
    "register-btn": "Регистрация",
    "admin-panel": "Панель администратора",
    "useful-links": "Полезные ссылки",
    "faq": "Часто задаваемые вопросы",
    "mobi-assistant": "Mobi — AI-помощник",
    "rules-safety": "Правила и безопасность",
    "posting-rules": "Правила публикации",
    "privacy-policy": "Политика конфиденциальности",
    "contact": "Контакты",
    "stores-tooltip-title": "Скоро откроется",
    "stores-tooltip-desc": "Официальные профили магазинов и корпоративные витрины скоро будут доступны.",
    "stores-tooltip-cta": "Нажмите для подробностей",
    "theme-toggle-dark": "Включить темную тему",
    "theme-toggle-light": "Включить светлую тему",
    "packages-title": "Пакеты продавца - Mobilim.az",
    "pkg-hero-chip": "Пакеты продавца",
    "pkg-hero-title": "Пакеты продавца Mobilim.az",
    "pkg-hero-desc": "Поскольку раздел магазинов пока не активен, все преимущества и рекламные услуги предоставляются в рамках Пакетов продавца. Продвигайте объявления и ускоряйте продажи с гибкими рекламными кредитами.",
    "pkg-badge-30days": "Срок действия 30 дней",
    "pkg-badge-credits": "Система рекламных кредитов",
    "pkg-badge-slots": "Готовые временные слоты",
    "pkg-badge-analytics": "Прозрачная аналитика",
    "pkg-sec-tag": "Активные пакеты",
    "pkg-sec-title": "Выберите подходящий пакет продавца",
    "pkg-sec-desc": "Все пакеты действуют 30 дней с момента покупки. Выбор на 90 дней отсутствует.",
    "pkg-choose-mini": "Выбрать Mini",
    "pkg-choose-plus": "Выбрать Plus",
    "pkg-choose-max": "Выбрать Max",
    "pkg-credit-title": "Как работает система рекламных кредитов?",
    "pkg-vip-title": "VIP Раздел — Правила витрины «Избранные телефоны»",
    "pkg-rules-title": "Правила пакетов и рекламы",
    "stores-badge": "ОЧЕНЬ СКОРО",
    "stores-title": "Официальная витрина магазинов скоро будет доступна!",
    "stores-desc": "Готовится единая официальная витрина и корпоративные профили магазинов для мобильных устройств, аксессуаров и брендов технологий.",
    "stores-search-placeholder": "Поиск активируется с официальным открытием магазинов...",
    "stores-search-pill": "Поиск скоро",
    "stores-early-btn": "Предварительная заявка на открытие магазина",
    "stores-early-badge": "Скоро",
    "stores-features-badge": "ЧТО ОЖИДАЕТСЯ?",
    "stores-features-heading": "Преимущества платформы магазинов Mobilim.az"
  }
};

function updateThemeIcon(isDark) {
  const themeToggle = document.getElementById('themeToggle');
  if (!themeToggle) return;
  const icon = themeToggle.querySelector('i');
  const lang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
  const i18n = COMPONENT_I18N[lang] || COMPONENT_I18N.AZ;
  if (icon) {
    if (isDark) {
      icon.className = 'fas fa-sun';
      themeToggle.setAttribute('title', i18n['theme-toggle-light'] || 'İşıqlı rejimə keç');
      themeToggle.setAttribute('aria-label', 'Toggle Light Mode');
    } else {
      icon.className = 'fas fa-moon';
      themeToggle.setAttribute('title', i18n['theme-toggle-dark'] || 'Qaranlıq rejimə keç');
      themeToggle.setAttribute('aria-label', 'Toggle Dark Mode');
    }
  }
}

function initThemeToggle() {
  const savedTheme = localStorage.getItem('mobilaz_theme');
  const isDark = savedTheme === 'dark';
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else if (savedTheme === 'light') {
    document.documentElement.removeAttribute('data-theme');
  }
  updateThemeIcon(isDark);

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle && !themeToggle.dataset.themeListenerAttached) {
    themeToggle.dataset.themeListenerAttached = 'true';
    themeToggle.addEventListener('click', (e) => {
      e.preventDefault();
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      if (newTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      localStorage.setItem('mobilaz_theme', newTheme);
      updateThemeIcon(newTheme === 'dark');
      document.dispatchEvent(new CustomEvent('mobilaz:themechange', { detail: { theme: newTheme } }));
      window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: newTheme } }));
    });
  }
}

function applyAppLanguage(lang) {
  let normalizedLang = (lang || 'AZ').toUpperCase().trim();
  if (normalizedLang === 'РУС' || normalizedLang === 'RU') normalizedLang = 'RUS';
  if (normalizedLang === 'EN') normalizedLang = 'ENG';
  if (!['AZ', 'ENG', 'RUS'].includes(normalizedLang)) normalizedLang = 'AZ';

  localStorage.setItem('lang', normalizedLang);
  document.documentElement.lang = normalizedLang === 'ENG' ? 'en' : (normalizedLang === 'RUS' ? 'ru' : 'az');

  const currentLangEl = document.getElementById('current-lang');
  if (currentLangEl) {
    const label = normalizedLang === 'RUS' ? 'РУС' : normalizedLang;
    currentLangEl.textContent = label;
  }

  // Combine dictionaries: component i18n + window.translations
  const dict = Object.assign(
    {},
    COMPONENT_I18N[normalizedLang] || {},
    (window.translations && window.translations[normalizedLang]) || {}
  );

  // Update elements with [data-translate]
  document.querySelectorAll('[data-translate]').forEach(el => {
    const key = el.getAttribute('data-translate');
    if (!key || !dict[key]) return;
    const val = dict[key];

    if (el.tagName === 'LI') {
      const storesTitle = el.querySelector('.nav-stores-title');
      if (storesTitle && (key === 'Stores' || key === 'stores')) {
        storesTitle.textContent = val;
        const soonBadge = el.querySelector('.nav-soon-text');
        if (soonBadge && dict['StoresSoon']) {
          soonBadge.textContent = dict['StoresSoon'];
        }
        return;
      }
      const link = el.querySelector('a');
      if (link) {
        const icon = link.querySelector('i');
        link.innerHTML = icon ? `${icon.outerHTML} ${val}` : val;
      }
    } else if (el.classList.contains('login-btn') || el.classList.contains('register-btn')) {
      const icon = el.querySelector('i');
      el.innerHTML = icon ? `${icon.outerHTML} ${val}` : val;
    } else if (el.classList.contains('theme-toggle')) {
      // Don't overwrite theme toggle icon
    } else {
      if (val.includes('<') && val.includes('>')) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    }
  });

  // Update <option> elements (select dropdowns) — yalnız mətn dəyişir, value qalır
  document.querySelectorAll('[data-translate-option]').forEach(el => {
    const key = el.getAttribute('data-translate-option');
    if (key && dict[key]) el.textContent = dict[key];
  });

  // Update stores tooltip
  const tooltipHeader = document.querySelector('.nav-stores-tooltip .tooltip-header');
  if (tooltipHeader && dict['stores-tooltip-title']) {
    tooltipHeader.innerHTML = `<i class="fas fa-clock"></i> ${dict['stores-tooltip-title']}`;
  }
  const tooltipDesc = document.querySelector('.nav-stores-tooltip .tooltip-desc');
  if (tooltipDesc && dict['stores-tooltip-desc']) {
    tooltipDesc.textContent = dict['stores-tooltip-desc'];
  }
  const tooltipCta = document.querySelector('.nav-stores-tooltip .tooltip-cta');
  if (tooltipCta && dict['stores-tooltip-cta']) {
    tooltipCta.innerHTML = `${dict['stores-tooltip-cta']} <i class="fas fa-arrow-right"></i>`;
  }

  // Update search input placeholder if present
  const searchInput = document.querySelector('.search-options input') || document.getElementById('searchInput');
  if (searchInput && dict['search-placeholder']) {
    searchInput.placeholder = dict['search-placeholder'];
  }

  // Update placeholders
  document.querySelectorAll('[data-translate-placeholder]').forEach(el => {
    const key = el.getAttribute('data-translate-placeholder');
    if (key && dict[key]) {
      el.placeholder = dict[key];
    }
  });

  // Update document.title
  document.querySelectorAll('[data-translate-title]').forEach(el => {
    const key = el.getAttribute('data-translate-title');
    if (key && dict[key]) {
      document.title = dict[key];
    }
  });

  // Update theme toggle tooltip according to current language
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  updateThemeIcon(isDark);

  document.dispatchEvent(new CustomEvent('mobilaz:languagechange', { detail: { lang: normalizedLang } }));
}

function initLanguageSwitcher() {
  window.setAppLanguage = applyAppLanguage;

  const langSwitcher = document.querySelector('.language-selector');
  if (langSwitcher && !langSwitcher.dataset.langListenerAttached) {
    langSwitcher.dataset.langListenerAttached = 'true';
    langSwitcher.addEventListener('click', (e) => {
      e.preventDefault();
      const current = (localStorage.getItem('lang') || 'AZ').toUpperCase();
      let next = 'AZ';
      if (current === 'AZ') next = 'ENG';
      else if (current === 'ENG') next = 'RUS';
      else next = 'AZ';
      applyAppLanguage(next);
    });
  }

  const savedLang = localStorage.getItem('lang') || 'AZ';
  applyAppLanguage(savedLang);
}

function initHeaderThemeAndLanguage() {
  initThemeToggle();
  initLanguageSwitcher();
}

function loadHeader() {
  const placeholder = document.getElementById('header-placeholder');
  if (placeholder) {
    placeholder.outerHTML = headerTemplate;
    if (typeof window.updateHeader === 'function') {
      window.updateHeader();
    }
    setupContactNavigation();
    initHeaderThemeAndLanguage();

    // Hamburger toggle
    const hamburger = document.getElementById('hamburgerBtn');
    const headerRight = document.querySelector('.header-right');
    if (hamburger && headerRight) {
      hamburger.addEventListener('click', () => {
        const isOpen = headerRight.classList.toggle('open');
        hamburger.classList.toggle('active', isOpen);
        hamburger.setAttribute('aria-expanded', isOpen);
      });
      // Close mobile menu when a nav link is clicked
      headerRight.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          headerRight.classList.remove('open');
          hamburger.classList.remove('active');
          hamburger.setAttribute('aria-expanded', 'false');
        });
      });
    }
  } else {
    // Header might already be in static DOM (e.g. custom page)
    initHeaderThemeAndLanguage();
  }
}

function loadFooter() {
  const currentYr = new Date().getFullYear();
  const placeholder = document.getElementById('footer-placeholder');
  if (placeholder) {
    placeholder.outerHTML = footerTemplate;
  }
  // Ensure any existing static footer without id gets footer-contact
  document.querySelectorAll('.footer-column').forEach(col => {
    if (!col.id && (col.querySelector('h3.contact') || col.querySelector('[data-translate="contact"]'))) {
      col.id = 'footer-contact';
    }
  });
  // Ensure any static footer with hardcoded 2025 is updated to current year
  document.querySelectorAll('.footer-bottom p').forEach(p => {
    if (p.textContent.includes('2025')) {
      p.innerHTML = p.innerHTML.replace(/2025/g, currentYr);
    }
  });

  // Fallback if FontAwesome icons are not loaded
  setTimeout(() => {
    const testIcon = document.querySelector('.social.whatsapp i');
    if (testIcon) {
      const beforeContent = window.getComputedStyle(testIcon, ':before').content;
      if (!beforeContent || beforeContent === 'none' || beforeContent === '""') {
        const fallbacks = { whatsapp: 'WA', instagram: 'IG', tiktok: 'TT', youtube: 'YT' };
        document.querySelectorAll('.social').forEach(link => {
          Object.keys(fallbacks).forEach(key => {
            if (link.classList.contains(key) && !link.textContent.trim()) {
              link.innerHTML = `<span style="font-size:12px;font-weight:700;letter-spacing:-0.5px;">${fallbacks[key]}</span>`;
            }
          });
        });
      }
    }
  }, 500);
}

/* ═══════════════════════════════════════════════
   Universal External Link & Contact Confirmation Modal
═══════════════════════════════════════════════ */
const EXT_I18N = {
  az: {
    phoneTitle: "Zəng etmək istəyirsiniz?",
    phoneDesc: (num) => `<strong>${num}</strong> nömrəsinə birbaşa zəng etmək istədiyinizdən əminsiniz?`,
    phoneConfirm: '<i class="fa-solid fa-phone"></i> Zəng et',
    copyNumber: '<i class="fa-regular fa-copy"></i> Nömrəni kopyala',
    copiedNumber: '<i class="fa-solid fa-check"></i> Kopyalandı!',

    instagramTitle: "Instagram səhifəsinə keçid",
    instagramDesc: "Mobilim.az saytından ayrılaraq rəsmi <strong>Instagram</strong> səhifəsinə keçmək istəyirsiniz?",
    instagramConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Instagram-a keç',

    tiktokTitle: "TikTok səhifəsinə keçid",
    tiktokDesc: "Mobilim.az saytından ayrılaraq rəsmi <strong>TikTok</strong> səhifəsinə keçmək istəyirsiniz?",
    tiktokConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> TikTok-a keç',

    whatsappTitle: "WhatsApp ilə əlaqə",
    whatsappDesc: "Mobilim.az-dan <strong>WhatsApp</strong> tətbiqinə keçib çat başlatmaq istəyirsiniz?",
    whatsappConfirm: '<i class="fa-brands fa-whatsapp"></i> WhatsApp-a keç',

    facebookTitle: "Facebook səhifəsinə keçid",
    facebookDesc: "Mobilim.az saytından ayrılaraq <strong>Facebook</strong> səhifəsinə keçmək istəyirsiniz?",
    facebookConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Facebook-a keç',

    youtubeTitle: "YouTube kanalına keçid",
    youtubeDesc: "Mobilim.az saytından ayrılaraq rəsmi <strong>YouTube</strong> kanalına keçmək istəyirsiniz?",
    youtubeConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> YouTube-a keç',

    emailTitle: "E-poçt göndərmək",
    emailDesc: (em) => `<strong>${em}</strong> ünvanına məktub yazmaq üçün e-poçt proqramını açmaq istəyirsiniz?`,
    emailConfirm: '<i class="fa-solid fa-envelope"></i> Poçt proqramını aç',

    generalTitle: "Xarici keçid",
    generalDesc: (url) => `Siz bu linkə keçid etmək üzrəsiniz:<br><strong style="word-break:break-all;">${url}</strong>`,
    generalConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Keçid et',

    cancel: "Ləğv et"
  },
  ru: {
    phoneTitle: "Совершить звонок?",
    phoneDesc: (num) => `Вы уверены, что хотите позвонить на номер <strong>${num}</strong>?`,
    phoneConfirm: '<i class="fa-solid fa-phone"></i> Позвонить',
    copyNumber: '<i class="fa-regular fa-copy"></i> Скопировать номер',
    copiedNumber: '<i class="fa-solid fa-check"></i> Скопировано!',

    instagramTitle: "Переход в Instagram",
    instagramDesc: "Вы хотите покинуть Mobilim.az и перейти на страницу <strong>Instagram</strong>?",
    instagramConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Перейти в Instagram',

    tiktokTitle: "Переход в TikTok",
    tiktokDesc: "Вы хотите покинуть Mobilim.az и перейти на страницу <strong>TikTok</strong>?",
    tiktokConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Перейти в TikTok',

    whatsappTitle: "Связаться в WhatsApp",
    whatsappDesc: "Вы хотите перейти в <strong>WhatsApp</strong> и начать диалог?",
    whatsappConfirm: '<i class="fa-brands fa-whatsapp"></i> Открыть WhatsApp',

    facebookTitle: "Переход в Facebook",
    facebookDesc: "Вы хотите покинуть Mobilim.az и перейти в <strong>Facebook</strong>?",
    facebookConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Перейти в Facebook',

    youtubeTitle: "Переход на YouTube",
    youtubeDesc: "Вы хотите покинуть Mobilim.az и перейти на канал <strong>YouTube</strong>?",
    youtubeConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Перейти на YouTube',

    emailTitle: "Отправить письмо",
    emailDesc: (em) => `Открыть почтовую программу для отправки письма на <strong>${em}</strong>?`,
    emailConfirm: '<i class="fa-solid fa-envelope"></i> Открыть почту',

    generalTitle: "Внешняя ссылка",
    generalDesc: (url) => `Вы переходите по внешней ссылке:<br><strong style="word-break:break-all;">${url}</strong>`,
    generalConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Перейти',

    cancel: "Отмена"
  },
  en: {
    phoneTitle: "Make a call?",
    phoneDesc: (num) => `Are you sure you want to call <strong>${num}</strong>?`,
    phoneConfirm: '<i class="fa-solid fa-phone"></i> Call',
    copyNumber: '<i class="fa-regular fa-copy"></i> Copy number',
    copiedNumber: '<i class="fa-solid fa-check"></i> Copied!',

    instagramTitle: "Open Instagram",
    instagramDesc: "Do you want to leave Mobilim.az and open <strong>Instagram</strong>?",
    instagramConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Go to Instagram',

    tiktokTitle: "Open TikTok",
    tiktokDesc: "Do you want to leave Mobilim.az and open <strong>TikTok</strong>?",
    tiktokConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Go to TikTok',

    whatsappTitle: "Contact via WhatsApp",
    whatsappDesc: "Do you want to open <strong>WhatsApp</strong> to start a chat?",
    whatsappConfirm: '<i class="fa-brands fa-whatsapp"></i> Open WhatsApp',

    facebookTitle: "Open Facebook",
    facebookDesc: "Do you want to leave Mobilim.az and open <strong>Facebook</strong>?",
    facebookConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Go to Facebook',

    youtubeTitle: "Open YouTube",
    youtubeDesc: "Do you want to leave Mobilim.az and open <strong>YouTube</strong>?",
    youtubeConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Go to YouTube',

    emailTitle: "Send an Email",
    emailDesc: (em) => `Do you want to open your mail client to send an email to <strong>${em}</strong>?`,
    emailConfirm: '<i class="fa-solid fa-envelope"></i> Open Mail Client',

    generalTitle: "External link",
    generalDesc: (url) => `You are about to navigate to:<br><strong style="word-break:break-all;">${url}</strong>`,
    generalConfirm: '<i class="fa-solid fa-arrow-up-right-from-square"></i> Continue',

    cancel: "Cancel"
  }
};

function escapeHtmlExt(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLinkPlatform(targetUrl) {
  if (!targetUrl || typeof targetUrl !== 'string') return null;
  const urlLower = targetUrl.toLowerCase().trim();
  if (urlLower.startsWith('tel:')) return 'phone';
  if (urlLower.startsWith('mailto:')) return 'email';
  if (urlLower.includes('instagram.com')) return 'instagram';
  if (urlLower.includes('tiktok.com')) return 'tiktok';
  if (urlLower.includes('wa.me') || urlLower.includes('whatsapp.com')) return 'whatsapp';
  if (urlLower.includes('facebook.com') || urlLower.includes('fb.com')) return 'facebook';
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'youtube';

  if (urlLower.startsWith('http://') || urlLower.startsWith('https://')) {
    try {
      const urlObj = new URL(targetUrl, window.location.origin);
      if (urlObj.origin !== window.location.origin && !urlObj.origin.includes('localhost') && !urlObj.origin.includes('127.0.0.1')) {
        return 'general';
      }
    } catch (e) {}
  }
  return null;
}

function ensureExternalConfirmModal() {
  let modal = document.getElementById('extConfirmModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'extConfirmModal';
  modal.className = 'ext-modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-hidden', 'true');

  modal.innerHTML = `
    <div class="ext-modal-card">
      <button type="button" class="ext-modal-close" id="extModalCloseBtn" aria-label="Bağla">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <div class="ext-modal-icon-wrap" id="extModalIconWrap">
        <i class="fa-solid fa-globe" id="extModalIcon"></i>
      </div>
      <h3 class="ext-modal-title" id="extModalTitle"></h3>
      <p class="ext-modal-desc" id="extModalDesc"></p>
      <div class="ext-modal-actions">
        <button type="button" class="ext-modal-btn-confirm" id="extModalConfirmBtn"></button>
        <button type="button" class="ext-modal-btn-copy" id="extModalCopyBtn" style="display: none;"></button>
        <button type="button" class="ext-modal-btn-cancel" id="extModalCancelBtn"></button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeModal = () => {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  const closeBtn = modal.querySelector('#extModalCloseBtn');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  const cancelBtn = modal.querySelector('#extModalCancelBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });

  return modal;
}

function openExternalConfirmModal(targetUrl, meta = {}) {
  if (!targetUrl) return;
  const modal = ensureExternalConfirmModal();
  const rawLang = (localStorage.getItem('lang') || document.documentElement.lang || 'az').toLowerCase().slice(0, 2);
  const langKey = EXT_I18N[rawLang] ? rawLang : 'az';
  const t = EXT_I18N[langKey];

  const platform = getLinkPlatform(targetUrl) || 'general';

  const iconWrap = modal.querySelector('#extModalIconWrap');
  const icon = modal.querySelector('#extModalIcon');
  const title = modal.querySelector('#extModalTitle');
  const desc = modal.querySelector('#extModalDesc');
  const confirmBtn = modal.querySelector('#extModalConfirmBtn');
  const copyBtn = modal.querySelector('#extModalCopyBtn');
  const cancelBtn = modal.querySelector('#extModalCancelBtn');

  iconWrap.className = 'ext-modal-icon-wrap platform-' + platform;

  if (platform === 'phone') {
    const rawNum = targetUrl.replace(/^tel:/i, '');
    const displayNum = meta.formattedNumber || rawNum;
    icon.className = 'fa-solid fa-phone';
    title.textContent = t.phoneTitle;
    desc.innerHTML = t.phoneDesc(escapeHtmlExt(displayNum));
    confirmBtn.innerHTML = t.phoneConfirm;

    copyBtn.style.display = 'inline-flex';
    copyBtn.innerHTML = t.copyNumber;
    copyBtn.onclick = () => {
      const copyVal = meta.formattedNumber || rawNum;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(copyVal).then(() => {
          copyBtn.innerHTML = t.copiedNumber;
          setTimeout(() => {
            copyBtn.innerHTML = t.copyNumber;
          }, 2000);
        }).catch(() => {});
      }
    };
  } else if (platform === 'instagram') {
    copyBtn.style.display = 'none';
    icon.className = 'fa-brands fa-instagram';
    title.textContent = t.instagramTitle;
    desc.innerHTML = t.instagramDesc;
    confirmBtn.innerHTML = t.instagramConfirm;
  } else if (platform === 'tiktok') {
    copyBtn.style.display = 'none';
    icon.className = 'fa-brands fa-tiktok';
    title.textContent = t.tiktokTitle;
    desc.innerHTML = t.tiktokDesc;
    confirmBtn.innerHTML = t.tiktokConfirm;
  } else if (platform === 'whatsapp') {
    copyBtn.style.display = 'none';
    icon.className = 'fa-brands fa-whatsapp';
    title.textContent = t.whatsappTitle;
    desc.innerHTML = t.whatsappDesc;
    confirmBtn.innerHTML = t.whatsappConfirm;
  } else if (platform === 'facebook') {
    copyBtn.style.display = 'none';
    icon.className = 'fa-brands fa-facebook';
    title.textContent = t.facebookTitle;
    desc.innerHTML = t.facebookDesc;
    confirmBtn.innerHTML = t.facebookConfirm;
  } else if (platform === 'youtube') {
    copyBtn.style.display = 'none';
    icon.className = 'fa-brands fa-youtube';
    title.textContent = t.youtubeTitle;
    desc.innerHTML = t.youtubeDesc;
    confirmBtn.innerHTML = t.youtubeConfirm;
  } else if (platform === 'email') {
    copyBtn.style.display = 'none';
    const emailTarget = targetUrl.replace(/^mailto:/i, '').split('?')[0];
    icon.className = 'fa-solid fa-envelope';
    title.textContent = t.emailTitle;
    desc.innerHTML = t.emailDesc(escapeHtmlExt(emailTarget));
    confirmBtn.innerHTML = t.emailConfirm;
  } else {
    copyBtn.style.display = 'none';
    icon.className = 'fa-solid fa-arrow-up-right-from-square';
    title.textContent = t.generalTitle;
    desc.innerHTML = t.generalDesc(escapeHtmlExt(targetUrl));
    confirmBtn.innerHTML = t.generalConfirm;
  }

  cancelBtn.textContent = t.cancel;

  confirmBtn.onclick = () => {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (targetUrl.startsWith('tel:') || targetUrl.startsWith('mailto:')) {
      window.location.href = targetUrl;
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
}

function initExternalLinkConfirmations() {
  if (window._extLinkConfirmationsInitialized) return;
  window._extLinkConfirmationsInitialized = true;

  document.addEventListener('click', (e) => {
    if (e.target.closest('#extConfirmModal')) return;

    const link = e.target.closest('a');
    if (!link) return;

    if (link.dataset.noExtConfirm === 'true') return;

    const href = link.getAttribute('href');
    if (!href || href === '#' || href.startsWith('javascript:')) return;

    const platform = getLinkPlatform(href);
    if (platform) {
      e.preventDefault();
      e.stopPropagation();
      const meta = {};
      if (platform === 'phone') {
        const textNum = link.textContent.trim();
        if (textNum && !textNum.includes('<') && textNum.length < 30) {
          meta.formattedNumber = textNum;
        }
      }
      openExternalConfirmModal(href, meta);
    }
  }, true);
}

window.openExternalConfirmModal = openExternalConfirmModal;
window.initExternalLinkConfirmations = initExternalLinkConfirmations;
window.initHeaderThemeAndLanguage = initHeaderThemeAndLanguage;
window.initThemeToggle = initThemeToggle;
window.updateThemeIcon = updateThemeIcon;
window.setAppLanguage = applyAppLanguage;

document.addEventListener('DOMContentLoaded', () => {
  loadHeader();
  loadFooter();
  setupContactNavigation();
  initExternalLinkConfirmations();
  initHeaderThemeAndLanguage();
  if (typeof window.updateHeader === 'function') {
    window.updateHeader();
  }
  
  // Dispatch a custom event indicating components are loaded
  document.dispatchEvent(new Event('componentsLoaded'));
});
