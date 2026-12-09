/* =========================================================
   CATEGORY → BRAND → MODEL DATA
   ========================================================= */

// Şəkil limiti — tək mənbə: config.js → window.MAX_IMAGES (backend MAX_UPLOAD_FILES = 10)
const MAX_IMAGES = Number(window.MAX_IMAGES) || 10;

// İcazə verilən şəkil formatları — backend uploadMiddleware.js ilə eyni məntiq.
// HEIC/HEIF (iPhone standartı) da qəbul edilir: göndərilməzdən ƏVVƏL brauzer daxilində
// heic2any kitabxanası ilə JPEG-ə çevrilir (serverdə HEIC dekoderi yoxdur).
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const isAllowedImage = (file) => {
  const mime = String(file.type || '').toLowerCase();
  const normalized = mime === 'image/jpg' ? 'image/jpeg' : mime;
  const heicByExt = /\.(heic|heif)$/i.test(file.name || '');
  const heicByMime = ['image/heic', 'image/heif'].includes(normalized);
  const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || '');
  if (heicByExt || heicByMime) return true;
  return (ALLOWED_IMAGE_TYPES.includes(normalized) || (extOk && (mime === '' || mime === 'application/octet-stream')));
};
const isHeicFile = (file) =>
  /\.(heic|heif)$/i.test(file.name || '') ||
  ['image/heic', 'image/heif'].includes(String(file.type || '').toLowerCase());

// HEIC → JPEG konversiyası:
//   1) NATİVE cəhd — Safari/iOS brauzerləri HEIC-i özü dekodlayır → canvas.toBlob
//      (ən çox iPhone istifadəçisi Safari-dədir — sıfır kitabxana, dərhal)
//   2) heic2any fallback — Chrome/Firefox kimi dekodlaya bilməyən brauzerlər üçün
async function convertHeicToJpeg(file) {
  // 1) Native cəhd (8s limit)
  const native = await new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const timer = setTimeout(() => { img.src = ''; resolve(null); }, 8000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const maxDim = 2400;
        let w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) { URL.revokeObjectURL(url); return resolve(null); }
        if (w > maxDim || h > maxDim) {
          const k = maxDim / Math.max(w, h);
          w = Math.round(w * k); h = Math.round(h * k);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => { URL.revokeObjectURL(url); resolve(blob); }, 'image/jpeg', 0.88);
      } catch (e) { clearTimeout(timer); URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
  if (native && native.size > 1024) {
    return new File([native], file.name.replace(/\.(heic|heif)$/i, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
  }
  // 2) heic2any fallback
  await loadHeic2any();
  const out = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.85 });
  const blob = Array.isArray(out) ? out[0] : out;
  return new File([blob], file.name.replace(/\.(heic|heif)$/i, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
}

// heic2any lazily yükləyir (~1.4MB) — yalnız HEIC seçiləndə lazım olur
let heic2anyLoader = null;
function loadHeic2any() {
  if (window.heic2any) return Promise.resolve();
  if (heic2anyLoader) return heic2anyLoader;
  heic2anyLoader = new Promise((resolve, reject) => {
    const sources = [
      'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js',
      'https://unpkg.com/heic2any@0.0.4/dist/heic2any.min.js'
    ];
    const tryLoad = (i) => {
      if (i >= sources.length) { heic2anyLoader = null; return reject(new Error('heic2any yüklenemedi')); }
      const s = document.createElement('script');
      s.src = sources[i];
      s.onload = () => resolve();
      s.onerror = () => { s.remove(); tryLoad(i + 1); };
      document.head.appendChild(s);
    };
    tryLoad(0);
  });
  return heic2anyLoader;
}

function isValidAzPhone(phone) {
  if (!phone) return false;
  const cleaned = String(phone).replace(/[\s\-\(\)\.]/g, '');
  return /^(\+994|0)?(10|12|50|51|55|60|70|77|99)\d{7}$/.test(cleaned);
}

// Kataloq — TƏK MƏNBƏ: JS/catalog.js (window.MOBILIM_CATALOG). Admin panel gələcəkdə dinamik idarə edəcək.
const CATALOG = (window.MOBILIM_CATALOG && window.MOBILIM_CATALOG.catalog) || {};

// Şəhər select-ini kataloqdan doldur (tək mənbə: catalog.js → cities)
(function fillCities() {
  const citySelect = document.getElementById('city');
  if (!citySelect || !window.MOBILIM_CATALOG || !Array.isArray(window.MOBILIM_CATALOG.cities)) return;
  const cities = window.MOBILIM_CATALOG.cities;
  const current = citySelect.value;
  citySelect.replaceChildren();
  const ph = document.createElement('option');
  ph.disabled = true;
  ph.selected = true;
  ph.value = '';
  ph.setAttribute('data-translate-option', 'elan-select');
  ph.textContent = 'Şəhəri seçin';
  citySelect.appendChild(ph);
  cities.forEach((c) => {
    const o = document.createElement('option');
    o.value = c;
    o.textContent = c;
    citySelect.appendChild(o);
  });
  if (current) citySelect.value = current;
})();

const base = window.API_URL || window.API_BASE || window.API_BASE_URL || (typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.origin ? `${window.location.origin}/api` : 'http://localhost:5000/api');
console.log('Using API base:', base);
const API_BASE = base;

async function getCsrf() {
  let token = window.CSRF_TOKEN || localStorage.getItem('csrfToken') || sessionStorage.getItem('csrfToken');
  if (!token) {
    try {
      const r = await fetch(`${base}/auth/csrf-token`, { credentials: 'include' });
      const d = await r.json();
      token = d.csrfToken;
      window.CSRF_TOKEN = token;
      localStorage.setItem('csrfToken', token);
      if (d.signedToken) {
        window.CSRF_SIGNED_TOKEN = d.signedToken;
        localStorage.setItem('csrfSignedToken', d.signedToken);
        sessionStorage.setItem('csrfSignedToken', d.signedToken);
      }
    } catch(e) { console.warn('CSRF alınmadı', e); }
  }
  return token;
}

const urlParams = typeof window !== 'undefined' && window.location && window.location.search
  ? new URLSearchParams(window.location.search)
  : new URLSearchParams('');

const editAdId = urlParams.get('edit') ? urlParams.get('edit').trim() : null;
const isEditMode = !!editAdId;
const isEdit = isEditMode;
let isEditLoading = false;
let isEditLoaded = false;
let existingAd = null;

/* =========================================================
   BRAND SELECT — update on category change
   ========================================================= */
const categorySelect = document.getElementById('category');
const brandSelect = document.getElementById('brand');
const modelSelect = document.getElementById('model');
const customBrandInput = document.getElementById('customBrand');
const customModelInput = document.getElementById('customModel');

// "Digər" / "Digər model" kimi seçim siyahısı dəyərləri — real ad kimi yazılmır,
// əvəzində istifadəçi marka/model adını əl ilə daxil edir.
function isOtherCatalogValue(value) {
  return /^dig[əe]r\b/i.test(String(value || '').trim());
}

// Seçilmiş dəyər "Digər"dirsə custom inputu göstər/gizlət.
function syncOtherInput(selectEl, inputEl, isOther) {
  if (!inputEl) return;
  if (isOther) {
    inputEl.style.display = 'block';
    inputEl.required = true;
  } else {
    inputEl.style.display = 'none';
    inputEl.required = false;
    inputEl.value = '';
  }
  if (selectEl) updateClearButtonState(selectEl);
}

function updateOtherInputs() {
  syncOtherInput(brandSelect, customBrandInput, isOtherCatalogValue(brandSelect ? brandSelect.value : ''));
  syncOtherInput(modelSelect, customModelInput, isOtherCatalogValue(modelSelect ? modelSelect.value : ''));
}

function resetSelectOptions(sel, placeholder) {
  if (!sel) return;
  sel.innerHTML = '';
  const opt = document.createElement('option');
  opt.disabled = true;
  opt.selected = true;
  opt.value = '';
  opt.textContent = placeholder;
  sel.appendChild(opt);
}

function updateClearButtonState(selectEl) {
  if (!selectEl) return;
  const wrapper = selectEl.closest('.select-wrapper');
  if (!wrapper) return;
  const clearBtn = wrapper.querySelector('.clear-select');
  const hasValue = !!(selectEl.value && String(selectEl.value).trim() !== '');
  if (clearBtn) {
    if (hasValue) {
      clearBtn.classList.add('visible');
    } else {
      clearBtn.classList.remove('visible');
    }
  }
  if (hasValue) {
    wrapper.classList.add('has-value');
  } else {
    wrapper.classList.remove('has-value');
  }
}
window.updateClearButtonState = updateClearButtonState;

function handleOtherSelect(selectEl, customInputId) {
  if (!selectEl) return;
  const customInput = document.getElementById(customInputId);
  if (selectEl.value === 'other') {
    if (customInput) {
      customInput.style.display = 'block';
      customInput.required = true;
      customInput.focus();
    }
  } else {
    if (customInput) {
      customInput.style.display = 'none';
      customInput.required = false;
      customInput.value = '';
    }
  }
  updateClearButtonState(selectEl);
}
window.handleOtherSelect = handleOtherSelect;

function clearSelect(id) {
  let targetId = id;
  if (id === 'yaddas') targetId = 'memory';
  const sel = (typeof targetId === 'string')
    ? (document.getElementById(targetId) || document.getElementById(id))
    : targetId;
  if (!sel) return;
  sel.value = '';
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  const actualId = sel.id;
  const custom = document.getElementById(actualId + '_custom') || (actualId === 'memory' ? document.getElementById('yaddas_custom') : null);
  if (custom) {
    custom.style.display = 'none';
    custom.required = false;
    custom.value = '';
  }
  updateClearButtonState(sel);
}
window.clearSelect = clearSelect;

if (typeof document !== 'undefined') {
  const initSelectClearButtons = () => {
    document.querySelectorAll('.select-wrapper select').forEach((sel) => {
      updateClearButtonState(sel);
      sel.addEventListener('change', () => updateClearButtonState(sel));
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSelectClearButtons);
  } else {
    initSelectClearButtons();
  }
}

function normalizeBrandKey(brand) {
  if (brand === 'Diger' || brand === 'Digər') {
    return 'Digər';
  }
  return brand;
}

function getCatalogModels(category, brand) {
  if (!category || !brand || !CATALOG[category]) return null;
  const canonicalBrand = normalizeBrandKey(brand);
  if (Array.isArray(CATALOG[category][canonicalBrand])) {
    return CATALOG[category][canonicalBrand];
  }
  if (Array.isArray(CATALOG[category][brand])) {
    return CATALOG[category][brand];
  }
  return null;
}

function populateBrands(category) {
  resetSelectOptions(brandSelect, category ? _t.brandSelectPlaceholder : _t.brandPlaceholder);
  resetSelectOptions(modelSelect, category ? _t.modelPlaceholderNoBrand : _t.modelPlaceholderCat);
  syncOtherInput(brandSelect, customBrandInput, false);
  syncOtherInput(modelSelect, customModelInput, false);

  if (!category || !CATALOG[category]) return;

  const brands = Object.keys(CATALOG[category]);
  // "Digər" həmişə siyahının sonunda göstərilir
  const sortedBrands = brands
    .filter(b => !isOtherCatalogValue(b))
    .concat(brands.filter(b => isOtherCatalogValue(b)));

  sortedBrands.forEach(brand => {
    const opt = document.createElement('option');
    opt.value = brand;
    // Show translated label for the "other" sentinel key
    const isOther = isOtherCatalogValue(brand);
    opt.textContent = isOther ? _t.digerLabel : catalogTypeLabel(brand);
    brandSelect.appendChild(opt);
  });
}

function populateModels(category, brand) {
  resetSelectOptions(modelSelect, _t.modelPlaceholderBrand);
  syncOtherInput(modelSelect, customModelInput, false);
  const models = getCatalogModels(category, brand);

  // Model siyahısı olmayan marka üçün də "Digər model" seçimi təklif olunur
  const safeModels = Array.isArray(models) && models.length ? models : ['Digər model'];
  const sortedModels = safeModels
    .filter(m => !isOtherCatalogValue(m))
    .concat(safeModels.filter(m => isOtherCatalogValue(m)));

  sortedModels.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    // Translate the generic "other model" sentinel
    opt.textContent = isOtherCatalogValue(m) ? _t.digerModel : m;
    modelSelect.appendChild(opt);
  });
}

// Translation strings for dynamic placeholders — updated via langchange
let _t = {
  brandPlaceholder: 'Əvvəlcə kateqoriya seçin',
  brandSelectPlaceholder: 'Marka seçin',
  modelPlaceholderCat: 'Əvvəlcə kateqoriya seçin',
  modelPlaceholderNoBrand: 'Əvvəlcə marka seçin',
  modelPlaceholderBrand: 'Model seçin',
  digerLabel: 'Digər',
  digerModel: 'Digər model',
};

// "Digər" seçildikdə açılan inputların placeholder-ləri (3 dil)
const CUSTOM_INPUT_PLACEHOLDERS = {
  AZ: { brand: 'Marka adını daxil edin', model: 'Model adını daxil edin' },
  RU: { brand: 'Введите название бренда', model: 'Введите название модели' },
  ENG: { brand: 'Enter brand name', model: 'Enter model name' }
};

// Növ qrupu etiketləri — Qulaqlıq tipləri və Aksesuar növləri üçün göstərilən ad.
// DƏYƏR həmişə AZ saxlanılır (DB + backend filtri üçün), yalnız etiket tərcümə olunur.
const CATALOG_TYPE_LABELS = {
  ENG: {
    'TWS (tam simsiz)': 'TWS (True Wireless)',
    'Naqilli': 'Wired',
    'Qulaq üstü (Over-Ear)': 'Over-Ear',
    'Qulaqdaxili (In-Ear)': 'In-Ear',
    'Qulaqlıqlı mikrofon': 'Headset with mic',
    'Şarj cihazı': 'Charger',
    'Kabellər': 'Cables',
    'Qoruyucu örtük': 'Cases & covers',
    'Ekran qoruyucu': 'Screen protector',
    'Power Bank': 'Power bank',
    'Simsiz şarj': 'Wireless charger',
    'Smart saat': 'Smart watch',
    'Dinamik (speaker)': 'Speaker',
    'Mikrofon': 'Microphone',
    'USB hub / adapter': 'USB hub & adapter',
    'Tripod / Selfie stick': 'Tripod & selfie stick',
    'Oyun aksesuarı': 'Gaming accessories',
    'Avtomobil aksesuarı': 'Car accessories',
    'Digər aksesuar': 'Other accessories'
  },
  RU: {
    'TWS (tam simsiz)': 'TWS (полностью беспроводные)',
    'Naqilli': 'Проводные',
    'Qulaq üstü (Over-Ear)': 'Полноразмерные (Over-Ear)',
    'Qulaqdaxili (In-Ear)': 'Внутриканальные (In-Ear)',
    'Qulaqlıqlı mikrofon': 'Гарнитура с микрофоном',
    'Şarj cihazı': 'Зарядное устройство',
    'Kabellər': 'Кабели',
    'Qoruyucu örtük': 'Чехлы и накладки',
    'Ekran qoruyucu': 'Защитное стекло',
    'Power Bank': 'Внешний аккумулятор',
    'Simsiz şarj': 'Беспроводная зарядка',
    'Smart saat': 'Смарт-часы',
    'Dinamik (speaker)': 'Колонка',
    'Mikrofon': 'Микрофон',
    'USB hub / adapter': 'USB-хаб и адаптер',
    'Tripod / Selfie stick': 'Штатив и монопод',
    'Oyun aksesuarı': 'Игровые аксессуары',
    'Avtomobil aksesuarı': 'Автоаксессуары',
    'Digər aksesuar': 'Другие аксессуары'
  }
};

// Növ etiketini seçilmiş dilə görə qaytarır (dəyər özü dəyişmir)
function catalogTypeLabel(value) {
  const lang = String(getElanLang() || 'AZ').toUpperCase();
  const map = lang.startsWith('RU') ? CATALOG_TYPE_LABELS.RU : (lang.startsWith('EN') ? CATALOG_TYPE_LABELS.ENG : null);
  if (!map) return value;
  return map[value] || value;
}

function applyCustomInputPlaceholders(langValue) {
  const lang = String(langValue || '').toUpperCase();
  const key = lang.startsWith('RU') ? 'RU' : (lang.startsWith('EN') ? 'ENG' : 'AZ');
  const p = CUSTOM_INPUT_PLACEHOLDERS[key];
  if (customBrandInput) customBrandInput.placeholder = p.brand;
  if (customModelInput) customModelInput.placeholder = p.model;
}


// Initialize — no category chosen yet
resetSelectOptions(brandSelect, _t.brandPlaceholder);
resetSelectOptions(modelSelect, _t.modelPlaceholderCat);
applyCustomInputPlaceholders(getElanLang());

// Sync with the central language switcher
function handleElanLanguageChange(e) {
  const lang = e?.detail?.lang || localStorage.getItem('lang') || 'AZ';
  const t = e?.detail?.t || (window.translations && (window.translations[lang] || window.translations['AZ'])) || {};
  if (!t) return;
  _t.brandPlaceholder = t['opt-brand-placeholder'] || _t.brandPlaceholder;
  _t.brandSelectPlaceholder = t['opt-brand-select'] || _t.brandSelectPlaceholder;
  _t.modelPlaceholderCat = t['opt-model-placeholder-cat'] || _t.modelPlaceholderCat;
  _t.modelPlaceholderNoBrand = t['opt-model-placeholder-nobrand'] || _t.modelPlaceholderNoBrand;
  _t.modelPlaceholderBrand = t['opt-model-placeholder-brand'] || _t.modelPlaceholderBrand;
  _t.digerLabel = t['opt-diger-brand'] || _t.digerLabel;
  _t.digerModel = t['opt-diger-model'] || _t.digerModel;
  applyCustomInputPlaceholders(lang);

  // Re-apply placeholder if brand/model still show the "choose category" message
  const brandOpt = brandSelect.options[0];
  if (brandOpt && brandOpt.disabled) {
    brandOpt.textContent = categorySelect.value ? _t.brandSelectPlaceholder : _t.brandPlaceholder;
  }

  const modelOpt = modelSelect.options[0];
  if (modelOpt && modelOpt.disabled) {
    modelOpt.textContent = !categorySelect.value
      ? _t.modelPlaceholderCat
      : (brandSelect.value ? _t.modelPlaceholderBrand : _t.modelPlaceholderNoBrand);
  }

  // Re-render current brand list with translated labels if a category is already selected
  if (categorySelect.value) {
    const currentBrand = brandSelect.value;
    const currentModel = modelSelect.value;
    populateBrands(categorySelect.value);
    if (currentBrand) {
      const normalizedBrand = normalizeBrandKey(currentBrand) || currentBrand;
      brandSelect.value = normalizedBrand;
      populateModels(categorySelect.value, normalizedBrand);
      if (currentModel) {
        modelSelect.value = currentModel;
      }
    }
  }

  if (isEditMode) {
    applyEditModeUI();
    if (!isEditLoaded || isEditLoading) {
      setEditFormEnabled(false);
    }
  }

  if (typeof renderAllImagePreviews === 'function') {
    renderAllImagePreviews();
  }
}
document.addEventListener('langchange', handleElanLanguageChange);
document.addEventListener('mobilaz:languagechange', handleElanLanguageChange);

/* =========================================================
   DYNAMIC SPECS ENGINE BY CATEGORY & BRAND
   ========================================================= */
function getSpecProfile(category, brand) {
  const cat = String(category || '').trim().toLowerCase();
  const br = String(brand || '').trim().toLowerCase();

  // Kateqoriya hələ seçilməyib → heç bir profilə xas sahə göstərilmir
  if (!cat) return 'none';
  if (cat === 'telefon') return 'phone';
  if (cat === 'planşet' || cat === 'planset') return 'tablet';
  // "Korpus" dəyəri köhnə elanlarla uyğunluq üçün saxlanılır — istifadəçiyə "Qoruyucu / Kabro" kimi görünür
  if (['korpus', 'qoruyucu / kabro', 'qoruyucu', 'kabro', 'case', 'cover'].includes(cat)) return 'case';
  if (cat === 'qulaqlıq' || cat === 'qulaqliq' || (cat === 'aksesuar' && br.includes('qulaqlıq'))) return 'headphone';

  if (cat === 'aksesuar') {
    if (br.includes('örtük') || br.includes('ortuk') || br.includes('kabro') || br.includes('qoruyucu') || br.includes('keys') || br.includes('case')) return 'case';
    if (br.includes('ekran qoruyucu') || br.includes('şüşə') || br.includes('suse') || br.includes('glass')) return 'glass';
    if (br.includes('şarj') || br.includes('sarj') || br.includes('adapter') || br.includes('charger')) return 'charger';
    if (br.includes('kabel')) return 'cable';
    if (br.includes('power bank') || br.includes('powerbank')) return 'powerbank';
    return 'accessory_other';
  }

  return 'phone';
}
window.getSpecProfile = getSpecProfile;

function updateDynamicSpecsUI() {
  const catVal = categorySelect ? categorySelect.value : '';
  const brandVal = brandSelect ? brandSelect.value : '';
  const profile = getSpecProfile(catVal, brandVal);

  const phoneTabletEl = document.getElementById('groupPhoneTabletSpecs');
  const caseEl = document.getElementById('groupCaseSpecs');
  const glassEl = document.getElementById('groupGlassSpecs');
  const headphoneEl = document.getElementById('groupHeadphoneSpecs');
  const chargerEl = document.getElementById('groupChargerSpecs');
  const cableEl = document.getElementById('groupCableSpecs');
  const powerbankEl = document.getElementById('groupPowerbankSpecs');
  const colorRowEl = document.getElementById('groupColorRow');

  if (phoneTabletEl) {
    const isVisible = (profile === 'phone' || profile === 'tablet');
    phoneTabletEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const memoryEl = document.getElementById('memory');
      const ramEl = document.getElementById('ram');
      const screenEl = document.getElementById('screen_size');
      const batteryEl = document.getElementById('battery');
      if (memoryEl) { memoryEl.value = ''; updateClearButtonState(memoryEl); }
      if (ramEl) { ramEl.value = ''; updateClearButtonState(ramEl); }
      if (screenEl) { screenEl.value = ''; updateClearButtonState(screenEl); }
      if (batteryEl) { batteryEl.value = ''; updateClearButtonState(batteryEl); }
    }
  }

  if (caseEl) {
    const isVisible = (profile === 'case');
    caseEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const matEl = document.getElementById('caseMaterial');
      if (matEl) { matEl.value = ''; updateClearButtonState(matEl); }
    }
  }

  if (glassEl) {
    const isVisible = (profile === 'glass');
    glassEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const glassTypeEl = document.getElementById('glassType');
      if (glassTypeEl) { glassTypeEl.value = ''; updateClearButtonState(glassTypeEl); }
    }
  }

  if (headphoneEl) {
    const isVisible = (profile === 'headphone');
    headphoneEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const connEl = document.getElementById('headphoneConnection');
      const typeEl = document.getElementById('headphoneType');
      if (connEl) { connEl.value = ''; updateClearButtonState(connEl); }
      if (typeEl) { typeEl.value = ''; updateClearButtonState(typeEl); }
    }
  }

  if (chargerEl) {
    const isVisible = (profile === 'charger');
    chargerEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const pwrEl = document.getElementById('chargerPower');
      const portEl = document.getElementById('chargerPort');
      if (pwrEl) { pwrEl.value = ''; updateClearButtonState(pwrEl); }
      if (portEl) { portEl.value = ''; updateClearButtonState(portEl); }
    }
  }

  if (cableEl) {
    const isVisible = (profile === 'cable');
    cableEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const ctypeEl = document.getElementById('cableType');
      const clenEl = document.getElementById('cableLength');
      if (ctypeEl) { ctypeEl.value = ''; updateClearButtonState(ctypeEl); }
      if (clenEl) { clenEl.value = ''; updateClearButtonState(clenEl); }
    }
  }

  if (powerbankEl) {
    const isVisible = (profile === 'powerbank');
    powerbankEl.style.display = isVisible ? 'block' : 'none';
    if (!isVisible) {
      const pbCapEl = document.getElementById('powerbankCapacity');
      if (pbCapEl) { pbCapEl.value = ''; updateClearButtonState(pbCapEl); }
    }
  }

  if (colorRowEl) {
    colorRowEl.style.display = (profile === 'glass' || profile === 'none') ? 'none' : 'block';
  }

  // Toggle feature chips
  const chips = document.querySelectorAll('#dynamicFeatureChips .chip-toggle');
  chips.forEach(chip => {
    const rawProfiles = chip.getAttribute('data-profile') || 'all';
    const allowed = rawProfiles.split(',').map(s => s.trim().toLowerCase());
    if (allowed.includes('all') || allowed.includes(profile)) {
      chip.style.display = 'inline-flex';
    } else {
      chip.style.display = 'none';
      const chk = chip.querySelector('input[type="checkbox"]');
      if (chk) chk.checked = false;
    }
  });
}
window.updateDynamicSpecsUI = updateDynamicSpecsUI;

categorySelect.addEventListener('change', () => {
  populateBrands(categorySelect.value);
  updateOtherInputs();
  updateDynamicSpecsUI();
});

brandSelect.addEventListener('change', () => {
  populateModels(categorySelect.value, brandSelect.value);
  updateOtherInputs();
  updateDynamicSpecsUI();
});

modelSelect.addEventListener('change', () => {
  updateOtherInputs();
});

/* =========================================================
   DESCRIPTION CHARACTER COUNTER
   ========================================================= */
const descArea = document.getElementById('description');
const descCount = document.getElementById('descCount');

if (descArea && descCount) {
  descArea.addEventListener('input', () => {
    const len = descArea.value.length;
    descCount.textContent = len;
    descCount.style.color = len > 950 ? '#e8445a' : '#999';
    if (descArea.value.length > 1000) {
      descArea.value = descArea.value.slice(0, 1000);
    }
  });
}

/* =========================================================
   DRAG & DROP + IMAGE PREVIEW (CREATE & EDIT MODES)
   ========================================================= */
const fileUploadArea = document.getElementById('fileUploadArea');
const fileInput = document.getElementById('images');
const previewGrid = document.getElementById('imagePreviewGrid');

let existingImages = [];
let selectedNewFiles = [];

function getElanLang() {
  const l = (localStorage.getItem('lang') || localStorage.getItem('selectedLanguage') || 'AZ').toUpperCase();
  if (l.startsWith('RU')) return 'RU';
  if (l.startsWith('EN')) return 'ENG';
  return 'AZ';
}

function syncFileInput() {
  if (!fileInput) return;
  try {
    const dt = new DataTransfer();
    selectedNewFiles.forEach(f => dt.items.add(f));
    fileInput.files = dt.files;
  } catch (e) {
    console.warn('DataTransfer sync error:', e);
  }
}

function getDisplayImageUrl(img) {
  if (!img) return '';
  if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:')) return img;
  const origin = (base || window.API_URL || (typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.origin ? `${window.location.origin}/api` : 'http://localhost:5000/api')).replace(/\/api\/?$/, '');
  return origin + (img.startsWith('/') ? img : '/' + img);
}

function updateImageRequirement() {
  if (!fileInput) return;
  const totalCount = existingImages.length + selectedNewFiles.length;
  if (totalCount > 0) {
    fileInput.removeAttribute('required');
  } else if (!isEditMode) {
    fileInput.setAttribute('required', 'required');
  }
}

function removeExistingImage(index) {
  if (isEditMode && (!isEditLoaded || isEditLoading)) return;
  if (index >= 0 && index < existingImages.length) {
    existingImages.splice(index, 1);
    renderAllImagePreviews();
    updateImageRequirement();
  }
}

function removeNewFile(index) {
  if (index >= 0 && index < selectedNewFiles.length) {
    selectedNewFiles.splice(index, 1);
    syncFileInput();
    renderAllImagePreviews();
    updateImageRequirement();
  }
}

function renderAllImagePreviews() {
  if (!previewGrid) return;
  previewGrid.innerHTML = '';

  const lang = getElanLang();

  // 1. Existing images from edit mode
  existingImages.forEach((imgSrc, index) => {
    const container = document.createElement('div');
    container.className = 'preview-thumb-container';

    const img = document.createElement('img');
    img.src = getDisplayImageUrl(imgSrc);
    img.className = 'preview-thumb';
    img.alt = `Mövcud şəkil ${index + 1}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'preview-remove-btn';
    removeBtn.innerHTML = '&times;';
    removeBtn.title = lang === 'RU' ? 'Удалить фото' : (lang === 'ENG' ? 'Delete photo' : 'Şəkli sil');

    removeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeExistingImage(index);
    });

    container.appendChild(img);
    container.appendChild(removeBtn);
    previewGrid.appendChild(container);
  });

  // 2. Newly selected files
  selectedNewFiles.forEach((file, index) => {
    const container = document.createElement('div');
    container.className = 'preview-thumb-container';

    const img = document.createElement('img');
    img.className = 'preview-thumb';
    img.alt = file.name || `Şəkil ${index + 1}`;
    try {
      img.src = URL.createObjectURL(file);
    } catch (e) {
      const reader = new FileReader();
      reader.onload = ev => { img.src = ev.target.result; };
      reader.readAsDataURL(file);
    }

    // HEIC/HEIF-i əksər brauzerlər (Chrome/Firefox) göstərə bilmir —
    // decode alınmasa nəzakətli placeholder kartı göstəririk (şəkil yenə yüklənəcək)
    img.onerror = () => {
      const ph = document.createElement('div');
      ph.className = 'preview-thumb preview-heic-placeholder';
      ph.title = file.name || '';
      ph.innerHTML = `<i class="fas fa-image"></i><span>HEIC</span>`;
      img.replaceWith(ph);
    };

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'preview-remove-btn';
    removeBtn.innerHTML = '&times;';
    removeBtn.title = lang === 'RU' ? 'Удалить фото' : (lang === 'ENG' ? 'Delete photo' : 'Şəkli sil');

    removeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeNewFile(index);
    });

    container.appendChild(img);
    container.appendChild(removeBtn);
    previewGrid.appendChild(container);
  });

  const totalCount = existingImages.length + selectedNewFiles.length;

  // 3. "+ Add more" card when 1 <= totalCount < MAX_IMAGES
  if (totalCount > 0 && totalCount < MAX_IMAGES) {
    const addCard = document.createElement('div');
    addCard.className = 'preview-add-card';
    const addLabel = lang === 'RU' ? '+ Еще' : (lang === 'ENG' ? '+ More' : '+ Əlavə et');
    addCard.innerHTML = `<i class="fas fa-plus" style="font-size:16px;"></i><span>${addLabel}</span>`;
    addCard.title = lang === 'RU' ? 'Добавить еще фото' : (lang === 'ENG' ? 'Add more photos' : 'Daha çox şəkil əlavə et');
    addCard.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (fileInput) fileInput.click();
    });
    previewGrid.appendChild(addCard);
  }

  // 4. Update status text
  const p = fileUploadArea ? fileUploadArea.querySelector('.file-upload-content p') : null;
  if (p) {
    if (totalCount > 0) {
      if (totalCount >= MAX_IMAGES) {
        if (lang === 'RU') {
          p.innerHTML = `<strong>${MAX_IMAGES} / ${MAX_IMAGES} фото выбрано</strong> (Максимальный лимит)`;
        } else if (lang === 'ENG') {
          p.innerHTML = `<strong>${MAX_IMAGES} / ${MAX_IMAGES} photos selected</strong> (Maximum limit reached)`;
        } else {
          p.innerHTML = `<strong>${MAX_IMAGES} / ${MAX_IMAGES} şəkil seçildi</strong> (Maksimum limit doldu)`;
        }
      } else {
        if (lang === 'RU') {
          p.innerHTML = `<strong>${totalCount} / ${MAX_IMAGES} фото выбрано</strong> — нажмите, чтобы добавить еще`;
        } else if (lang === 'ENG') {
          p.innerHTML = `<strong>${totalCount} / ${MAX_IMAGES} photos selected</strong> — click to add more`;
        } else {
          p.innerHTML = `<strong>${totalCount} / ${MAX_IMAGES} şəkil seçildi</strong> — daha çox şəkil əlavə etmək üçün klikləyin`;
        }
      }
    } else {
      if (lang === 'RU') {
        p.innerHTML = `<span data-translate="elan-upload-text">Перетащите фотографии сюда или</span> <span data-translate="elan-upload-span" style="color:#6a35b5;font-weight:600;text-decoration:underline">выберите</span>`;
      } else if (lang === 'ENG') {
        p.innerHTML = `<span data-translate="elan-upload-text">Drag and drop photos here or</span> <span data-translate="elan-upload-span" style="color:#6a35b5;font-weight:600;text-decoration:underline">browse</span>`;
      } else {
        p.innerHTML = `<span data-translate="elan-upload-text">Şəkilləri buraya sürükleyin və ya</span> <span data-translate="elan-upload-span" style="color:#6a35b5;font-weight:600;text-decoration:underline">seçin</span>`;
      }
    }
  }
}

async function appendFiles(sourceFiles) {
  if (isEditMode && (!isEditLoaded || isEditLoading)) return;

  const rawFiles = Array.from(sourceFiles || []);
  if (!rawFiles.length) return;

  const lang = getElanLang();

  // 1. Format yoxlaması — SƏSSİZ FILTRLƏNMİR, hər rədd edilən fayl üçün bildiriş göstərilir
  const imageFiles = rawFiles.filter(isAllowedImage);
  const invalidFiles = rawFiles.filter(f => !isAllowedImage(f));
  if (invalidFiles.length) {
    const names = invalidFiles.map(f => f.name).join(', ');
    const msg = lang === 'RU'
      ? `Эти файлы не поддерживаются и не были добавлены: ${names}. Принимаются только форматы JPG, PNG, WEBP, HEIC.`
      : (lang === 'ENG'
          ? `These files are not supported and were skipped: ${names}. Only JPG, PNG, WEBP, HEIC formats are accepted.`
          : `Bu fayllar dəstəklənmir və əlavə edilmədi: ${names}. Yalnız JPG, PNG, WEBP, HEIC formatları qəbul olunur.`);
    alert(msg);
  }

  if (!imageFiles.length) return;

  // 1b. HEIC/HEIF → JPEG (brauzer daxilində). iPhone şəkilləri belə problemsiz yüklənir.
  let readyFiles = imageFiles.filter(f => !isHeicFile(f));
  const heicFiles = imageFiles.filter(isHeicFile);
  if (heicFiles.length) {
    const p = fileUploadArea ? fileUploadArea.querySelector('.file-upload-content p') : null;
    const prevHtml = p ? p.innerHTML : '';
    try {
      if (p) p.innerHTML = `<i class="fas fa-spinner fa-spin"></i> HEIC şəkillər JPEG-ə çevrilir... (${heicFiles.length})`;
      // Hər fayl üçün 30s limit — asılı qalmalar vaxtında aşkarlanır
      const withTimeout = (promise) => Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('HEIC konversiya vaxtı bitdi')), 30000))
      ]);
      for (const hf of heicFiles) {
        const jpegFile = await withTimeout(convertHeicToJpeg(hf));
        readyFiles.push(jpegFile);
      }
      if (p) p.innerHTML = prevHtml;
    } catch (convErr) {
      console.error('HEIC conversion failed:', convErr);
      if (p) p.innerHTML = prevHtml;
      const msg = lang === 'RU'
        ? 'HEIC фото не удалось преобразовать. Отправьте фото в формате JPEG (на iPhone: Настройки → Камера → Форматы → «Наиболее совместимый»).'
        : (lang === 'ENG'
            ? 'Could not convert the HEIC photo. Please send it as JPEG (on iPhone: Settings → Camera → Formats → "Most Compatible").'
            : 'HEIC şəkli çevrilə bilmədi. Şəkli JPEG formatında göndərin (iPhone-da: Parametrlər → Kamera → Formatlar → «Ən uyğunluqlu»).');
      alert(msg);
      return;
    }
  }

  // 2. Filter file size (5MB limit)
  const validSizeFiles = [];
  const oversizedFiles = [];
  readyFiles.forEach(f => {
    if (f.size > 5 * 1024 * 1024) {
      oversizedFiles.push(f.name);
    } else {
      validSizeFiles.push(f);
    }
  });

  if (oversizedFiles.length > 0) {
    const msg = lang === 'RU'
      ? `Следующие файлы превышают 5МБ и не были добавлены: ${oversizedFiles.join(', ')}`
      : (lang === 'ENG'
          ? `The following files exceed 5MB and were skipped: ${oversizedFiles.join(', ')}`
          : `Bu faylların ölçüsü 5MB-dən böyükdür və əlavə edilmədi: ${oversizedFiles.join(', ')}`);
    alert(msg);
  }

  if (!validSizeFiles.length) return;

  // 3. Avoid duplicate files by name, size, lastModified
  const uniqueFilesToAdd = validSizeFiles.filter(newF => {
    return !selectedNewFiles.some(existingF =>
      existingF.name === newF.name && existingF.size === newF.size && existingF.lastModified === newF.lastModified
    );
  });

  if (!uniqueFilesToAdd.length) {
    return;
  }

  // 4. Calculate available slots
  const currentTotal = existingImages.length + selectedNewFiles.length;
  const remainingSlots = Math.max(0, MAX_IMAGES - currentTotal);

  if (remainingSlots <= 0) {
    const msg = lang === 'RU'
      ? `Уже выбрано максимум ${MAX_IMAGES} фото. Новые фото не могут быть добавлены.`
      : (lang === 'ENG'
          ? `Maximum of ${MAX_IMAGES} photos reached. No more photos can be added.`
          : `Artıq maksimum ${MAX_IMAGES} şəkil seçilib. Yeni şəkil əlavə edilə bilməz.`);
    alert(msg);
    return;
  }

  const filesToAdd = uniqueFilesToAdd.slice(0, remainingSlots);
  const exceedsLimit = uniqueFilesToAdd.length > remainingSlots;

  // 5. Append new files cumulatively
  selectedNewFiles.push(...filesToAdd);

  // 6. Synchronize fileInput.files via DataTransfer
  syncFileInput();

  // 7. Re-render UI
  renderAllImagePreviews();
  updateImageRequirement();

  if (exceedsLimit) {
    const msg = lang === 'RU'
      ? `Максимум ${MAX_IMAGES} фото. Добавлено только ${filesToAdd.length} фото.`
      : (lang === 'ENG'
          ? `Maximum ${MAX_IMAGES} photos allowed. Only ${filesToAdd.length} photos were added.`
          : `Maksimum ${MAX_IMAGES} şəkil əlavə edilə bilər. Yalnız ilk ${filesToAdd.length} şəkil əlavə edildi.`);
    alert(msg);
  }
}

if (fileInput) {
  fileInput.addEventListener('click', (e) => {
    const currentTotal = existingImages.length + selectedNewFiles.length;
    if (currentTotal >= MAX_IMAGES) {
      e.preventDefault();
      const lang = getElanLang();
      const msg = lang === 'RU'
        ? `Можно загрузить максимум ${MAX_IMAGES} фото. Чтобы добавить новое фото, сначала удалите одно из текущих.`
        : (lang === 'ENG'
            ? `You can upload up to ${MAX_IMAGES} photos. To add a new photo, please remove an existing one first.`
            : `Maksimum ${MAX_IMAGES} şəkil yükləyə bilərsiniz. Yeni şəkil əlavə etmək üçün əvvəlcə mövcud şəkillərdən birini silin.`);
      alert(msg);
      return;
    }
    fileInput.value = '';
  });

  fileInput.addEventListener('change', () => {
    if (isEditMode && (!isEditLoaded || isEditLoading)) {
      syncFileInput();
      return;
    }
    if (fileInput.files && fileInput.files.length) {
      appendFiles(fileInput.files);
    }
  });
}

if (fileUploadArea) {
  fileUploadArea.addEventListener('dragover', e => {
    e.preventDefault();
    if (isEditMode && (!isEditLoaded || isEditLoading)) {
      return;
    }
    fileUploadArea.classList.add('dragover');
  });
  fileUploadArea.addEventListener('dragleave', () => fileUploadArea.classList.remove('dragover'));
  fileUploadArea.addEventListener('drop', e => {
    e.preventDefault();
    fileUploadArea.classList.remove('dragover');
    if (isEditMode && (!isEditLoaded || isEditLoading)) {
      return;
    }
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length) {
      appendFiles(dt.files);
    }
  });
}



function applyEditModeUI() {
  const heroTitle = document.querySelector('.ad-hero-title');
  if (heroTitle) {
    heroTitle.textContent = 'Elanı Redaktə Et';
    heroTitle.removeAttribute('data-translate');
  }
  const heroSubtitle = document.querySelector('.ad-hero-subtitle');
  if (heroSubtitle) {
    heroSubtitle.textContent = 'Elan məlumatlarını yeniləyin və dəyişiklikləri yadda saxlayın';
    heroSubtitle.removeAttribute('data-translate');
  }
  const heroBadge = document.querySelector('.ad-hero-badge span');
  if (heroBadge) {
    heroBadge.textContent = 'Redaktə';
    heroBadge.removeAttribute('data-translate');
  }
  if (typeof document !== 'undefined') {
    document.title = 'Elanı Redaktə Et - Mobilim.az';
  }

  const submitBtn = document.querySelector('.ad-form-btn');
  if (submitBtn) {
    const btnSpan = submitBtn.querySelector('span') || submitBtn;
    btnSpan.textContent = 'Yadda Saxla';
    submitBtn.removeAttribute('data-translate');
  }

  const formCard = document.querySelector('.ad-form-card');
  if (formCard && !document.getElementById('editModeIndicator')) {
    const indicator = document.createElement('div');
    indicator.id = 'editModeIndicator';
    indicator.style.cssText = 'background:rgba(106, 53, 181, 0.08);border:1px solid rgba(106, 53, 181, 0.25);color:var(--primary-color, #6a35b5);padding:12px 18px;border-radius:10px;margin-bottom:24px;display:flex;align-items:center;gap:10px;font-weight:600;font-size:15px;';
    indicator.innerHTML = '<i class="fas fa-edit"></i> <span>Elanı redaktə edirsiniz</span>';
    formCard.prepend(indicator);
  }
}

function decodeBasicEntities(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const COLOR_VALUE_ALIASES = {
  'qara': 'black', 'black': 'black', 'kosmik qara': 'black', 'black titanium': 'titanium-black',
  'ağ': 'white', 'ag': 'white', 'white': 'white', 'starlight': 'white',
  'qızılı': 'gold', 'qizili': 'gold', 'gold': 'gold',
  'gümüşü': 'silver', 'gumusu': 'silver', 'silver': 'silver',
  'boz': 'grey', 'grey': 'grey', 'gray': 'grey', 'space grey': 'grey',
  'qrafit': 'graphite', 'graphite': 'graphite',
  'mavi': 'blue', 'blue': 'blue', 'açıq mavi': 'blue', 'aciq mavi': 'blue',
  'göy': 'darkblue', 'goy': 'darkblue', 'darkblue': 'darkblue', 'midnight': 'darkblue', 'deep blue': 'darkblue',
  'yaşıl': 'green', 'yasil': 'green', 'green': 'green',
  'zümrüd yaşılı': 'emerald', 'zumrud yasili': 'emerald', 'emerald': 'emerald', 'alpine green': 'emerald',
  'sarı': 'yellow', 'sari': 'yellow', 'yellow': 'yellow',
  'qırmızı': 'red', 'qirmizi': 'red', 'red': 'red', 'product red': 'red',
  'çəhrayı': 'pink', 'cehrayi': 'pink', 'pink': 'pink', 'rose gold': 'pink',
  'bənövşəyi': 'purple', 'benovseyi': 'purple', 'purple': 'purple', 'violet': 'purple',
  'dərin bənövşəyi': 'deeppurple', 'derin benovseyi': 'deeppurple', 'deeppurple': 'deeppurple', 'deep purple': 'deeppurple',
  'narıncı': 'orange', 'narinci': 'orange', 'orange': 'orange',
  'titan qara': 'titanium-black', 'titanium-black': 'titanium-black',
  'titan təbii': 'titanium-natural', 'titan tebii': 'titanium-natural', 'titanium-natural': 'titanium-natural', 'natural titanium': 'titanium-natural',
  'titan ağ': 'titanium-white', 'titan ag': 'titanium-white', 'titanium-white': 'titanium-white', 'white titanium': 'titanium-white',
  'titan göy': 'titanium-blue', 'titan goy': 'titanium-blue', 'titanium-blue': 'titanium-blue', 'blue titanium': 'titanium-blue',
  'bürünc': 'bronze', 'burunc': 'bronze', 'bronze': 'bronze',
  'bej': 'beige', 'beige': 'beige',
  'qəhvəyi': 'brown', 'qehveyi': 'brown', 'brown': 'brown',
  'şəffaf': 'transparent', 'seffaf': 'transparent', 'transparent': 'transparent'
};

// Köhnə (silinmiş) seçim dəyərini formada saxlayır — edit zamanı məlumat itməsin.
function appendLegacySelectOption(selectEl, value, label) {
  const opt = document.createElement('option');
  opt.value = value;
  opt.textContent = label;
  opt.dataset.legacy = '1';
  selectEl.appendChild(opt);
  return opt;
}

function setSelectValueWithFallback(selectEl, value, allowDynamicFallback = false) {
  if (!selectEl || value === undefined || value === null) return;
  const rawStr = String(value).trim();
  if (!rawStr) {
    selectEl.value = '';
    updateClearButtonState(selectEl);
    return;
  }

  const decoded = decodeBasicEntities(rawStr);
  const norm = decoded.trim().toLowerCase();

  // 1. Exact match by value
  let matchingOpt = Array.from(selectEl.options || []).find((opt) =>
    opt.value === decoded || opt.value === rawStr || decodeBasicEntities(opt.value) === decoded
  );

  // 2. Case-insensitive value match
  if (!matchingOpt) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value.toLowerCase() === norm);
  }

  // 3. Color matching
  if (!matchingOpt && (selectEl.id === 'color' || selectEl.name === 'color')) {
    const targetKey = COLOR_VALUE_ALIASES[norm];
    if (targetKey) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value.toLowerCase() === targetKey);
    }
    if (!matchingOpt) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => {
        const text = (opt.textContent || opt.text || '').toLowerCase();
        return text.includes(norm);
      });
    }
  }

  // 4. Memory matching (128GB, 128 GB, köhnə 64-dan-az / 512-den-cox)
  if (!matchingOpt && (selectEl.id === 'memory' || selectEl.name === 'memory')) {
    if (norm === 'below-64' || norm === '64-dan-az' || norm.includes('< 64') || norm.includes('<64')) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === '64-dan-az' || opt.value === 'below-64')
        || appendLegacySelectOption(selectEl, rawStr, '< 64 GB');
    } else if (norm === '512+' || norm === '512-den-cox' || norm.includes('512+')) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === '512-den-cox' || opt.value === '512+')
        || appendLegacySelectOption(selectEl, rawStr, '512+ GB');
    } else {
      const numOnly = norm.replace(/\s*gb$/i, '').trim();
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === numOnly || opt.value.toLowerCase() === numOnly);
    }
  }

  // 5. RAM matching (8GB, 8 GB, köhnə 16-dan-cox)
  if (!matchingOpt && (selectEl.id === 'ram' || selectEl.name === 'ram')) {
    if (norm === '16+' || norm === '16-dan-cox' || norm.includes('16+')) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === '16-dan-cox' || opt.value === '16+')
        || appendLegacySelectOption(selectEl, rawStr, '16+ GB');
    } else {
      const numOnly = norm.replace(/\s*gb$/i, '').trim();
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === numOnly || opt.value.toLowerCase() === numOnly);
    }
  }

  // 6. Battery matching (5000 mAh, 5000)
  if (!matchingOpt && (selectEl.id === 'battery' || selectEl.id === 'powerbankCapacity')) {
    const numOnly = norm.replace(/\s*mah$/i, '').replace(/,/g, '').trim();
    matchingOpt = Array.from(selectEl.options || []).find((opt) => {
      const optValNorm = opt.value.toLowerCase().replace(/\s*mah$/i, '').replace(/,/g, '').trim();
      return optValNorm === numOnly;
    });
  }

  // 6b. Köhnə batareya aralıqlarını yeni bucket-lərə map et (edit zamanı)
  if (!matchingOpt && selectEl.id === 'battery') {
    if (norm === '3000-4000' || norm === '4000-5000') {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === '3000-4500');
    } else if (norm === '5000+') {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === '>4500');
    }
  }

  // 6c. Köhnə charger gücü dəyərlərini yeni bucket-lərə map et
  if (!matchingOpt && selectEl.id === 'chargerPower') {
    const powerLegacyMap = {
      '20w': '18W-20W',
      '25w-35w': '21W-35W',
      '45w-65w': '36W-65W',
      '67w-100w': '66W-100W',
      '120w+': '101W+'
    };
    const targetPower = powerLegacyMap[norm];
    if (targetPower) {
      matchingOpt = Array.from(selectEl.options || []).find((opt) => opt.value === targetPower);
    }
  }

  // 7. Condition & General Aliases
  if (!matchingOpt && (decoded === 'Diger' || decoded === 'Digər' || norm === 'other')) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) =>
      opt.value === 'Digər' || opt.value === 'Diger' || opt.value === 'other'
    );
  }
  if (!matchingOpt && (norm === 'yeni' || norm.includes('yeni'))) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) =>
      opt.value === 'Yeni' || opt.value === 'yeni'
    );
  }
  if (!matchingOpt && (norm === 'islenmis' || norm === 'işlənmiş' || norm.includes('işlənmiş') || norm.includes('islenmis'))) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) =>
      opt.value === 'İşlənmiş' || opt.value === 'islenmis'
    );
  }
  if (!matchingOpt && (norm === 'temir-olunub' || norm === 'təmir olunub' || norm.includes('təmir'))) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) =>
      opt.value === 'Təmir olunub' || opt.value === 'temir-olunub'
    );
  }

  // 8. Flexible match by option text
  if (!matchingOpt) {
    matchingOpt = Array.from(selectEl.options || []).find((opt) => {
      const optText = (opt.textContent || opt.text || '').toLowerCase().trim();
      return optText === norm || optText.startsWith(norm + ' ') || optText.startsWith(norm + '(');
    });
  }

  if (matchingOpt) {
    selectEl.value = matchingOpt.value;
    updateClearButtonState(selectEl);
    return;
  }

  // If not in options, check if there's an 'other' option and custom input (e.g. custom memory/ram/battery/color)
  const customInput = document.getElementById(selectEl.id + '_custom') || (selectEl.id === 'memory' ? document.getElementById('yaddas_custom') : null);
  const otherOpt = Array.from(selectEl.options || []).find((opt) => opt.value === 'other');
  if (otherOpt && customInput) {
    selectEl.value = 'other';
    customInput.style.display = 'block';
    customInput.value = decoded;
    updateClearButtonState(selectEl);
    return;
  }

  // If dynamic fallback is explicitly allowed (e.g. custom model name), append option
  if (allowDynamicFallback) {
    const opt = document.createElement('option');
    opt.value = decoded;
    opt.textContent = decoded;
    selectEl.appendChild(opt);
    selectEl.value = decoded;
  } else {
    // For structured dropdowns, safely reset to unselected placeholder
    selectEl.value = '';
  }
  updateClearButtonState(selectEl);
}


// Edit rejimində kataloqda olmayan (əl ilə yazılmış) marka/modeli
// "Digər" seçimi + custom input vasitəsilə bərpa edir.
function setSelectWithOtherFallback(selectEl, value, customInput) {
  if (!selectEl || value === undefined || value === null || String(value).trim() === '') return;
  const target = String(value).trim();

  if (isOtherCatalogValue(target)) {
    const placeholderOpt = Array.from(selectEl.options || []).find((opt) => isOtherCatalogValue(opt.value));
    if (placeholderOpt) selectEl.value = placeholderOpt.value;
    if (customInput) {
      customInput.value = '';
      customInput.style.display = 'block';
      customInput.required = true;
    }
    updateClearButtonState(selectEl);
    return;
  }

  setSelectValueWithFallback(selectEl, target);
  if (selectEl.value && selectEl.value.toLowerCase() === target.toLowerCase()) {
    syncOtherInput(selectEl, customInput, false);
    return;
  }

  const otherOpt = Array.from(selectEl.options || []).find((opt) => isOtherCatalogValue(opt.value));
  if (otherOpt) {
    selectEl.value = otherOpt.value;
    if (customInput) {
      customInput.value = target;
      customInput.style.display = 'block';
      customInput.required = true;
    }
  } else {
    const opt = document.createElement('option');
    opt.value = target;
    opt.textContent = target;
    selectEl.appendChild(opt);
    selectEl.value = target;
  }
  updateClearButtonState(selectEl);
}

function populateFormWithAd(ad) {
  if (!ad) return;

  // 1. Category
  if (ad.category) {
    setSelectValueWithFallback(categorySelect, ad.category);
    populateBrands(ad.category);
  }

  // 2. Brand
  if (ad.brand) {
    setSelectWithOtherFallback(brandSelect, ad.brand, customBrandInput);
    populateModels(categorySelect ? categorySelect.value : '', brandSelect.value);
  }

  // 3. Model
  if (ad.modelName) {
    setSelectWithOtherFallback(modelSelect, ad.modelName, customModelInput);
  }
  updateOtherInputs();


  // 4. Price
  if (ad.price !== undefined && ad.price !== null) {
    const priceEl = document.getElementById('price');
    if (priceEl) priceEl.value = ad.price;
  }

  // 5. Condition
  if (ad.condition) {
    const conditionEl = document.getElementById('condition');
    if (conditionEl) setSelectValueWithFallback(conditionEl, ad.condition);
  }

  // 6. City / Region
  if (ad.city) {
    const cityEl = document.getElementById('city');
    if (cityEl) setSelectValueWithFallback(cityEl, ad.city);
  }

  // 7. Contact Phone
  if (ad.contactPhone) {
    if (typeof setPhoneValue === 'function') {
      setPhoneValue('phone', 'adPhonePrefix', ad.contactPhone);
    } else {
      const phoneEl = document.getElementById('phone');
      if (phoneEl) phoneEl.value = ad.contactPhone;
    }
  }

  // 8. Description
  if (ad.description) {
    const descEl = document.getElementById('description');
    if (descEl) {
      descEl.value = ad.description;
      const descCount = document.getElementById('descCount');
      if (descCount) descCount.textContent = descEl.value.length;
    }
  }

  // 9. Specs
  if (ad.specs) {
    if (typeof updateDynamicSpecsUI === 'function') updateDynamicSpecsUI();

    const memoryEl = document.getElementById('memory');
    if (memoryEl && ad.specs.memory) setSelectValueWithFallback(memoryEl, ad.specs.memory);

    const ramEl = document.getElementById('ram');
    if (ramEl && ad.specs.ram) setSelectValueWithFallback(ramEl, ad.specs.ram);

    const colorEl = document.getElementById('color');
    if (colorEl && ad.specs.color) setSelectValueWithFallback(colorEl, ad.specs.color);

    const screenSizeEl = document.getElementById('screen_size');
    if (screenSizeEl && ad.specs.screenSize) setSelectValueWithFallback(screenSizeEl, ad.specs.screenSize);

    const batteryEl = document.getElementById('battery');
    if (batteryEl && ad.specs.battery) setSelectValueWithFallback(batteryEl, ad.specs.battery);

    // Accessory specific fields
    const caseMaterialEl = document.getElementById('caseMaterial');
    if (caseMaterialEl && ad.specs.material) setSelectValueWithFallback(caseMaterialEl, ad.specs.material);

    const glassTypeEl = document.getElementById('glassType');
    if (glassTypeEl && ad.specs.glassType) setSelectValueWithFallback(glassTypeEl, ad.specs.glassType);

    const headphoneConnEl = document.getElementById('headphoneConnection');
    if (headphoneConnEl && ad.specs.connectionType) setSelectValueWithFallback(headphoneConnEl, ad.specs.connectionType);

    const headphoneTypeEl = document.getElementById('headphoneType');
    if (headphoneTypeEl && ad.specs.headphoneType) setSelectValueWithFallback(headphoneTypeEl, ad.specs.headphoneType);

    const chargerPowerEl = document.getElementById('chargerPower');
    if (chargerPowerEl && ad.specs.power) setSelectValueWithFallback(chargerPowerEl, ad.specs.power);

    const chargerPortEl = document.getElementById('chargerPort');
    if (chargerPortEl && ad.specs.portType) setSelectValueWithFallback(chargerPortEl, ad.specs.portType);

    const cableTypeEl = document.getElementById('cableType');
    if (cableTypeEl && ad.specs.cableType) setSelectValueWithFallback(cableTypeEl, ad.specs.cableType);

    const cableLengthEl = document.getElementById('cableLength');
    if (cableLengthEl && ad.specs.cableLength) setSelectValueWithFallback(cableLengthEl, ad.specs.cableLength);

    const pbCapEl = document.getElementById('powerbankCapacity');
    if (pbCapEl && ad.specs.battery) setSelectValueWithFallback(pbCapEl, ad.specs.battery);

    if (ad.specs.features) {
      const f = ad.specs.features;
      ['nfc', 'fingerprint', 'waterproof', 'expandable', 'delivery', 'magsafe', 'microphone', 'anc', 'fastCharge', 'wirelessCharge', 'oleophobic', 'stylus', 'simCard'].forEach(featKey => {
        const el = document.getElementById(featKey);
        if (el) el.checked = !!f[featKey];
      });
      // Zərbəyə davamlı ayrı sahədir — waterproof ilə QARIŞDIRILMIR
      if (document.getElementById('caseShockproof')) {
        document.getElementById('caseShockproof').checked = !!f.shockproof;
      }
      if (document.getElementById('pbWireless')) {
        document.getElementById('pbWireless').checked = !!f.wirelessCharge;
      }
    }
  }

  // 10. Existing Images
  existingImages = Array.isArray(ad.images) ? [...ad.images] : [];
  selectedNewFiles = [];
  syncFileInput();
  renderAllImagePreviews();
  updateImageRequirement();
}

function setEditFormEnabled(enabled) {
  const form = document.getElementById('adForm');
  if (!form) return;

  const controls = form.querySelectorAll('input, select, textarea, button');
  controls.forEach(ctrl => {
    if ((ctrl.classList && ctrl.classList.contains('edit-retry-btn')) || (ctrl.closest && ctrl.closest('.edit-error-banner'))) {
      return;
    }
    ctrl.disabled = !enabled;
  });

  const uploadArea = document.getElementById('fileUploadArea');
  if (uploadArea) {
    if (!enabled) {
      uploadArea.classList.add('upload-disabled');
      uploadArea.style.pointerEvents = 'none';
      uploadArea.style.opacity = '0.5';
    } else {
      uploadArea.classList.remove('upload-disabled');
      uploadArea.style.pointerEvents = '';
      uploadArea.style.opacity = '';
    }
  }

  const chips = form.querySelectorAll('.chip-toggle');
  chips.forEach(chip => {
    if (!enabled) {
      chip.style.pointerEvents = 'none';
      chip.style.opacity = '0.5';
    } else {
      chip.style.pointerEvents = '';
      chip.style.opacity = '';
    }
  });

  const removeBtns = form.querySelectorAll('.preview-remove-btn');
  removeBtns.forEach(btn => {
    btn.disabled = !enabled;
    if (!enabled) {
      btn.style.pointerEvents = 'none';
    } else {
      btn.style.pointerEvents = '';
    }
  });

  const submitBtn = document.querySelector('.ad-form-btn');
  if (submitBtn) {
    submitBtn.disabled = !enabled;
  }
}

function renderEditErrorBanner(errorMessage) {
  const formCard = document.querySelector('.ad-form-card');
  if (!formCard) return;

  const oldBanner = formCard.querySelector('.edit-error-banner');
  if (oldBanner) oldBanner.remove();

  const errorBanner = document.createElement('div');
  errorBanner.className = 'edit-error-banner';
  errorBanner.setAttribute('role', 'alert');
  errorBanner.style.cssText = 'background:#fee2e2;color:#991b1b;border:1px solid #f87171;padding:18px 20px;border-radius:10px;margin-bottom:24px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.05);';

  const messageDiv = document.createElement('div');
  messageDiv.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:15px;';

  const icon = document.createElement('i');
  icon.className = 'fas fa-exclamation-triangle';
  messageDiv.appendChild(icon);

  const textSpan = document.createElement('span');
  textSpan.textContent = errorMessage || 'Elan məlumatlarını yükləmək mümkün olmadı.';
  messageDiv.appendChild(textSpan);

  errorBanner.appendChild(messageDiv);

  const actionsDiv = document.createElement('div');
  actionsDiv.style.cssText = 'margin-top:14px;display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'edit-retry-btn';
  retryBtn.style.cssText = 'background:#dc2626;color:#ffffff;border:none;border-radius:6px;padding:8px 20px;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 1px 3px rgba(0,0,0,0.15);';

  const retryIcon = document.createElement('i');
  retryIcon.className = 'fas fa-redo-alt';
  retryBtn.appendChild(retryIcon);

  const retryText = document.createElement('span');
  retryText.textContent = 'Yenidən cəhd et';
  retryBtn.appendChild(retryText);

  retryBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (isEditLoading) return;
    retryBtn.disabled = true;
    retryBtn.style.opacity = '0.7';
    retryBtn.style.cursor = 'not-allowed';
    const span = retryBtn.querySelector('span');
    if (span) span.textContent = 'Yüklənir…';
    initEditMode();
  });

  const cabinetLink = document.createElement('a');
  cabinetLink.href = 'cabinet.html';
  cabinetLink.style.cssText = 'color:#7f1d1d;font-size:13px;text-decoration:underline;font-weight:500;';
  cabinetLink.textContent = 'Şəxsi kabinetə qayıt';

  actionsDiv.appendChild(retryBtn);
  actionsDiv.appendChild(cabinetLink);
  errorBanner.appendChild(actionsDiv);

  formCard.prepend(errorBanner);
}

async function initEditMode() {
  if (!isEditMode) return;
  if (isEditLoading) return;

  applyEditModeUI();

  isEditLoading = true;
  isEditLoaded = false;
  setEditFormEnabled(false);

  const submitBtn = document.querySelector('.ad-form-btn');
  const btnSpan = submitBtn ? (submitBtn.querySelector('span') || submitBtn) : null;
  if (submitBtn) submitBtn.disabled = true;
  if (btnSpan) btnSpan.textContent = 'Elan məlumatları yüklənir…';

  const formCard = document.querySelector('.ad-form-card');
  const existingBanner = formCard ? formCard.querySelector('.edit-error-banner') : null;
  if (existingBanner) {
    const retryBtn = existingBanner.querySelector('.edit-retry-btn');
    if (retryBtn) {
      retryBtn.disabled = true;
      retryBtn.style.opacity = '0.7';
      retryBtn.style.cursor = 'not-allowed';
      const span = retryBtn.querySelector('span');
      if (span) span.textContent = 'Yüklənir…';
    }
  }

  try {
    const token = window.getToken ? window.getToken() : (localStorage.getItem('token') || localStorage.getItem('accessToken') || sessionStorage.getItem('token') || '');
    if (!token) {
      if (typeof renderEditErrorBanner === 'function') renderEditErrorBanner('Redaktə üçün hesabınıza daxil olmalısınız.');
      setTimeout(() => { window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.href); }, 1500);
      return;
    }
    const headers = { 'Authorization': `Bearer ${token}` };

    let res;
    try {
      res = await fetch(`${base}/listings/${encodeURIComponent(editAdId)}`, {
        method: 'GET',
        credentials: 'include',
        headers
      }).catch(() => null);
      if (!res || !res.ok) {
        res = await fetch(`${base}/ads/${encodeURIComponent(editAdId)}`, {
          method: 'GET',
          credentials: 'include',
          headers
        });
      }
    } catch (networkErr) {
      throw new Error('Serverlə əlaqə qurulmadı. Zəhmət olmasa internet bağlantınızı və ya serverin aktivliyini yoxlayın.');
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      if (res.status === 400) {
        throw new Error(errData.message || 'Elan identifikatoru (ID) yalnışdır.');
      } else if (res.status === 401) {
        try {
          const me = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
          if (me.status === 401) {
            console.warn('Token truly expired in edit mode, auto clearing...');
            ['token','accessToken','authToken','adminToken','jwt'].forEach(k => {
              try { localStorage.removeItem(k); } catch(e){}
              try { sessionStorage.removeItem(k); } catch(e){}
            });
            window.location.href = 'login.html?expired=1&redirect=' + encodeURIComponent(window.location.href);
            return;
          }
        } catch(e) {}
      } else if (res.status === 403) {
        throw new Error(errData.message || 'Bu elana düzəliş etmək hüququnuz yoxdur.');
      } else if (res.status === 404) {
        throw new Error(errData.message || 'Elan tapılmadı və ya silinib.');
      } else {
        throw new Error(errData.message || 'Elanı yükləmək mümkün olmadı.');
      }
    }

    const ad = await res.json();
    if (!ad || !ad._id) {
      throw new Error('Elan məlumatları tapılmadı.');
    }

    existingAd = ad;
    if (existingAd && existingAd.sellerType === 'store') {
      const existingStoreId = existingAd.store?._id || existingAd.store || null;
      if (existingStoreId) {
        const optDivEdit = document.getElementById('storePostOption');
        if (optDivEdit) optDivEdit.style.display = 'block';
        const checkBox = document.getElementById('postAsStore');
        if (checkBox) checkBox.checked = true;
        const nameEl = document.getElementById('myStoreName');
        const sName = existingAd.store?.name || existingAd.store?.storeName || '';
        if (nameEl && sName) nameEl.textContent = sName;
      }
    }

    if (formCard) {
      const banner = formCard.querySelector('.edit-error-banner');
      if (banner) banner.remove();
    }

    populateFormWithAd(ad);
    isEditLoading = false;
    isEditLoaded = true;
    setEditFormEnabled(true);
    if (submitBtn) submitBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Yadda Saxla';

  } catch (err) {
    console.error('Error loading ad for edit:', err);
    isEditLoading = false;
    isEditLoaded = false;
    existingImages = [];
    selectedNewFiles = [];
    syncFileInput();
    renderAllImagePreviews();
    updateImageRequirement();
    setEditFormEnabled(false);

    if (submitBtn) submitBtn.disabled = true;
    if (btnSpan) btnSpan.textContent = 'Xəta baş verdi';

    renderEditErrorBanner(err.message || 'Elan məlumatları yüklənə bilmədi.');
  }
}

async function initStoreOption(){
  const storeOptionDiv = document.getElementById('storePostOption');
  const checkBox = document.getElementById('postAsStore');
  const nameSpan = document.getElementById('myStoreName');
  let storeId = null;
  let storeName = '';
  // 1. Try localStorage fast path (if future backend adds it)
  try {
    const cu = JSON.parse(localStorage.getItem('mobilaz_current_user')||'{}') || JSON.parse(localStorage.getItem('user')||'{}') || {};
    storeId = cu.storeId || cu.store?._id || cu.store || cu.shopId || cu.shop?._id || null;
    storeName = cu.storeName || cu.store?.name || '';
  } catch(e){}
  // 2. REAL source - fetch from API
  try {
    const token = window.getToken ? window.getToken() : (localStorage.getItem('token') || localStorage.getItem('accessToken') || sessionStorage.getItem('token') || '');
    if (token) {
      const res = await fetch(`${base}/stores/my`, { credentials: 'include', headers: { 'Authorization': `Bearer ${token}` } });
      let data = null;
      if (res.ok) {
        data = await res.json();
      } else if (res.status === 404) {
        console.info('Mağazanız yoxdur');
        storeId = null;
        storeName = '';
      }
      // data can be {store: {...}} or {...} or [...]
      const storeObj = data?.store || data?.data || (Array.isArray(data)? data[0] : data) || null;
      if (storeObj && (storeObj._id || storeObj.id)) {
        storeId = storeObj._id || storeObj.id;
        storeName = storeObj.name || storeName;
      }
    }
  } catch(e){ console.warn('store fetch failed', e.message); }
  // 3. Show UI
  if (storeId && storeOptionDiv) {
    storeOptionDiv.style.display = 'block';
    if (nameSpan && storeName) nameSpan.textContent = storeName;
    if (checkBox) checkBox.checked = true;
    // save for submit handler
    window._mobilaz_myStoreId = storeId;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', async () => {
      if (typeof setupPhoneInputMask === 'function') {
        setupPhoneInputMask('phone', 'adPhonePrefix');
      }
      const curUser = (typeof getUser === 'function') ? getUser() : null;
      if (curUser && curUser.phone && !isEditMode) {
        if (typeof setPhoneValue === 'function') {
          setPhoneValue('phone', 'adPhonePrefix', curUser.phone);
        }
      }
      if (typeof updateDynamicSpecsUI === 'function') updateDynamicSpecsUI();
      await initStoreOption();
      initEditMode();
    });
  } else {
    (async () => {
      if (typeof setupPhoneInputMask === 'function') {
        setupPhoneInputMask('phone', 'adPhonePrefix');
      }
      const curUser = (typeof getUser === 'function') ? getUser() : null;
      if (curUser && curUser.phone && !isEditMode) {
        if (typeof setPhoneValue === 'function') {
          setPhoneValue('phone', 'adPhonePrefix', curUser.phone);
        }
      }
      await initStoreOption();
      initEditMode();
    })();
  }
}

/* =========================================================
   FORM SUBMIT — CREATE (POST) / EDIT (PUT)
   ========================================================= */

const adFormEl = document.getElementById('adForm');
if (adFormEl) {
  adFormEl.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (isEditMode && (!isEditLoaded || isEditLoading)) {
      alert('Elan məlumatları yüklənməyib və ya xəta baş verib. Redaktə rejimində yeni elan yaradıla bilməz.');
      return;
    }

    // ── 1. Auth guard ───────────────────────────────────────
    const token = window.getToken
      ? window.getToken()
      : (localStorage.getItem('token') || localStorage.getItem('accessToken') || sessionStorage.getItem('token') || '');

    if (!token) {
      alert('Elan yerləşdirmək üçün hesabınıza daxil olun.');
      const search = (window.location && window.location.search) ? window.location.search : '';
      const target = search ? `elan-yerlesdir.html${search}` : 'elan-yerlesdir.html';
      window.location.href = `login.html?redirect=${encodeURIComponent(target)}`;
      return;
    }

    // ── 2. Basic validation ─────────────────────────────────
    syncFileInput();
    const currentExistingCount = (isEditMode && Array.isArray(existingImages)) ? existingImages.length : 0;
    const newFileCount = selectedNewFiles.length;
    const totalImageCount = newFileCount + currentExistingCount;

    if (totalImageCount > MAX_IMAGES) {
      alert(`Maksimum ${MAX_IMAGES} şəkil yükləyə bilərsiniz.`);
      return;
    }

    const category    = categorySelect ? categorySelect.value : '';
    const brandRaw    = brandSelect ? brandSelect.value : '';
    const modelRaw    = modelSelect ? modelSelect.value : '';
    // "Digər" seçilibsə, DB-yə seçim siyahısı dəyəri deyil, istifadəçinin yazdığı ad gedir
    const customBrandVal = customBrandInput ? customBrandInput.value.trim() : '';
    const customModelVal = customModelInput ? customModelInput.value.trim() : '';
    const brand       = isOtherCatalogValue(brandRaw) ? customBrandVal : brandRaw;
    const model       = isOtherCatalogValue(modelRaw) ? customModelVal : modelRaw;
    const priceRaw    = document.getElementById('price')?.value || '';
    const priceNum    = Number(priceRaw);
    if (!priceRaw || Number.isNaN(priceNum) || priceNum <= 0) {
      alert('Düzgün qiymət daxil edin.');
      return;
    }
    const price       = priceNum;
    const phoneInput  = document.getElementById('phone');
    const phone       = phoneInput ? phoneInput.value.trim() : '';
    const cityEl      = document.getElementById('city');
    const city        = cityEl ? cityEl.value : '';

    if (!category)           { alert('Zəhmət olmasa kateqoriya seçin.');  return; }
    if (!brand)              {
      if (isOtherCatalogValue(brandRaw) && customBrandInput) customBrandInput.focus();
      alert(isOtherCatalogValue(brandRaw) ? 'Zəhmət olmasa marka adını daxil edin.' : 'Zəhmət olmasa marka seçin.');
      return;
    }
    if (!model)              {
      if (isOtherCatalogValue(modelRaw) && customModelInput) customModelInput.focus();
      alert(isOtherCatalogValue(modelRaw) ? 'Zəhmət olmasa model adını daxil edin.' : 'Zəhmət olmasa model seçin.');
      return;
    }
    // Seçim siyahısındakı ümumi dəyərlər konkret marka/model kimi qəbul edilmir
    if (/^(all|bütün|butun)/i.test(brand) || /^(all|bütün|butun)/i.test(model)) {
      alert('Zəhmət olmasa konkret marka və model seçin');
      return;
    }
    if (!city)               { alert('Zəhmət olmasa region seçin.');      return; }
    if (!phone)              { alert('Əlaqə nömrəsini daxil edin.');      return; }

    let finalPhone = '';
    if (typeof validatePhoneNumber === 'function') {
      const phoneCheck = validatePhoneNumber('phone', 'adPhonePrefix');
      if (!phoneCheck.valid) {
        alert(phoneCheck.message || 'Düzgün əlaqə nömrəsi daxil edin.');
        const phoneEl = document.getElementById('phone');
        if (phoneEl) {
          phoneEl.focus();
          phoneEl.style.borderColor = '#ef4444';
        }
        return;
      }
      finalPhone = phoneCheck.fullPhone;
    } else {
      if (!isValidAzPhone(phone)) {
        alert('Düzgün əlaqə nömrəsi daxil edin (məs: (50) 123-45-67).');
        const phoneEl = document.getElementById('phone');
        if (phoneEl) {
          phoneEl.focus();
          phoneEl.style.borderColor = '#ef4444';
        }
        return;
      }
      finalPhone = phone;
    }

    if (totalImageCount < 1) {
      alert('Ən az 1 şəkil seçin.');
      return;
    }
    if (totalImageCount > MAX_IMAGES) {
      alert(`Maksimum ${MAX_IMAGES} şəkil yükləyə bilərsiniz.`);
      return;
    }

    // ── Format yoxlaması (müdafiə məqsədilə — seçim anında artıq yoxlanılıb).
    // Səssiz filtrlənmir: problemli fayl varsa göndərişi dayandır və səbəbini bildir.
    const invalidAtSubmit = selectedNewFiles.filter(f => !isAllowedImage(f));
    if (invalidAtSubmit.length > 0) {
      const lang = getElanLang();
      const names = invalidAtSubmit.map(f => f.name).join(', ');
      const msg = lang === 'RU'
        ? `${names} — неподдерживаемый формат. Только JPG, PNG, WEBP, HEIC. Удалите эти фото и попробуйте снова.`
        : (lang === 'ENG'
            ? `${names} — unsupported format. Only JPG, PNG, WEBP, HEIC. Please remove these photos and try again.`
            : `${names} — dəstəklənməyən format. Yalnız JPG, PNG, WEBP, HEIC. Bu şəkilləri silib yenidən cəhd edin.`);
      alert(msg);
      return;
    }
    const validImageFiles = selectedNewFiles.filter(f => f.type && f.type.startsWith('image/'));
    const oversizedFile = validImageFiles.find(f => f.size > 5 * 1024 * 1024);
    if (oversizedFile) {
      alert(`"${oversizedFile.name}" faylının ölçüsü 5MB-dən böyükdür. Zəhmət olmasa hər biri 5MB-dən kiçik şəkillər seçin.`);
      return;
    }

    // ── 3. UI: show loading state ───────────────────────────
    const submitBtn  = document.querySelector('.ad-form-btn');
    const btnSpan    = submitBtn ? (submitBtn.querySelector('span') || submitBtn) : null;
    const originalTxt = isEditMode ? 'Yadda Saxla' : (btnSpan ? btnSpan.textContent : 'Elan yerləşdir');
    if (submitBtn) submitBtn.disabled = true;
    if (btnSpan) {
      btnSpan.textContent = isEditMode ? 'Məlumatlar yenilənir…' : 'Elan göndərilir…';
    }

    try {
      const csrf = await getCsrf();
      const csrfSigned = localStorage.getItem('csrfSignedToken') || sessionStorage.getItem('csrfSignedToken') || window.CSRF_SIGNED_TOKEN || '';

      console.log('Submitting ad with token exists:', !!token, 'csrf exists:', !!csrf);

      // ── Build specs object ─────────────────────────────
      function getSpecValue(selectId, customInputId) {
        const select = document.getElementById(selectId);
        if (!select) return null;
        const val = select.value ? select.value.trim() : '';
        if (val === 'other') {
          const custom = document.getElementById(customInputId || (selectId + '_custom'));
          return (custom && custom.value.trim()) ? custom.value.trim() : null;
        }
        return val || null;
      }

      function getConditionValue() {
        const condEl = document.getElementById('condition');
        if (!condEl) return null;
        const val = condEl.value ? condEl.value.trim() : '';
        if (val === 'other') {
          const custom = document.getElementById('condition_custom');
          return (custom && custom.value.trim()) ? custom.value.trim() : null;
        }
        return val || null;
      }

      const conditionVal = getConditionValue();
      const catVal = categorySelect ? categorySelect.value : '';
      const brandVal = brand;
      const profile = getSpecProfile(catVal, brandVal);

      const specs = {
        color:          (profile !== 'glass') ? getSpecValue('color', 'color_custom') : null,
        memory:         (profile === 'phone' || profile === 'tablet') ? getSpecValue('memory', 'memory_custom') : null,
        ram:            (profile === 'phone' || profile === 'tablet') ? getSpecValue('ram', 'ram_custom') : null,
        screenSize:     (profile === 'phone' || profile === 'tablet') ? getSpecValue('screen_size', 'screen_size_custom') : null,
        battery:        (profile === 'powerbank') ? (document.getElementById('powerbankCapacity')?.value || null) : ((profile === 'phone' || profile === 'tablet') ? getSpecValue('battery', 'battery_custom') : null),
        material:       (profile === 'case') ? (document.getElementById('caseMaterial')?.value || null) : null,
        glassType:      (profile === 'glass') ? (document.getElementById('glassType')?.value || null) : null,
        connectionType: (profile === 'headphone') ? (document.getElementById('headphoneConnection')?.value || null) : null,
        headphoneType:  (profile === 'headphone') ? (document.getElementById('headphoneType')?.value || null) : null,
        power:          (profile === 'charger') ? (document.getElementById('chargerPower')?.value || null) : null,
        portType:       (profile === 'charger') ? (document.getElementById('chargerPort')?.value || null) : null,
        cableType:      (profile === 'cable') ? (document.getElementById('cableType')?.value || null) : null,
        cableLength:    (profile === 'cable') ? (document.getElementById('cableLength')?.value || null) : null,
        features: {
          nfc:            Boolean(document.getElementById('nfc')?.checked),
          fingerprint:    Boolean(document.getElementById('fingerprint')?.checked),
          // Suya davamlı və Zərbəyə davamlı FƏRQLİ xüsusiyyətlərdir — ayrı-ayrı saxlanır
          // (əvvəllər hər ikisi OR lanıb waterproof-a yazılırdı → məlumat itkisi)
          waterproof:     Boolean(document.getElementById('waterproof')?.checked),
          shockproof:     Boolean(document.getElementById('caseShockproof')?.checked),
          expandable:     Boolean(document.getElementById('expandable')?.checked),
          delivery:       Boolean(document.getElementById('delivery')?.checked),
          magsafe:        Boolean(document.getElementById('magsafe')?.checked),
          microphone:     Boolean(document.getElementById('microphone')?.checked),
          anc:            Boolean(document.getElementById('anc')?.checked),
          fastCharge:     Boolean(document.getElementById('fastCharge')?.checked),
          wirelessCharge: Boolean(document.getElementById('wirelessCharge')?.checked || document.getElementById('pbWireless')?.checked),
          oleophobic:     Boolean(document.getElementById('oleophobic')?.checked),
          stylus:         Boolean(document.getElementById('stylus')?.checked),
          simCard:        Boolean(document.getElementById('simCard')?.checked)
        }
      };

      const cuRaw = localStorage.getItem('mobilaz_current_user') || localStorage.getItem('user') || '{}';
      let cu = {};
      try { cu = JSON.parse(cuRaw); } catch(e) {}
      const storeIdFromInit = window._mobilaz_myStoreId || null;
      const storeId = storeIdFromInit || cu.storeId || cu.store?._id || cu.store || cu.shopId || cu.shop?._id || null;
      const storeName = cu.storeName || cu.store?.name || cu.shopName || cu.shop?.name || 'Mağazam';
      const optDiv = document.getElementById('storePostOption');
      const checkBox = document.getElementById('postAsStore');
      const nameEl = document.getElementById('myStoreName');
      if (storeId && optDiv) {
        optDiv.style.display = 'block';
        if (nameEl) nameEl.textContent = storeName;
      }
      const isStore = !!(storeId && (checkBox ? checkBox.checked : true));

      const formData = new FormData();
      formData.append('category', category);
      formData.append('brand', brand);
      formData.append('modelName', model);
      formData.append('price', String(price));
      if (conditionVal) formData.append('condition', conditionVal);
      formData.append('description', document.getElementById('description')?.value || '');
      formData.append('city', city);
      formData.append('contactPhone', finalPhone);
      if (specs.memory) formData.append('yaddas', specs.memory);
      if (specs.ram) formData.append('ram', specs.ram);
      formData.append('specs', JSON.stringify(specs));

      if (existingImages && existingImages.length) {
        formData.append('images', JSON.stringify(existingImages));
      }
      validImageFiles.forEach(file => formData.append('images', file));

      const reqHeaders = {
        'Authorization': `Bearer ${token}`
      };
      if (csrf) reqHeaders['X-CSRF-Token'] = csrf;
      if (csrfSigned) reqHeaders['X-CSRF-Signed-Token'] = csrfSigned;
      // Content-Type YOXDUR - FormData üçün browser özü boundary ilə qoyur!

      if (isEditMode) {
        if (btnSpan) btnSpan.textContent = 'Məlumatlar yenilənir…';

        let updateRes = await fetch(`${base}/listings/${encodeURIComponent(editAdId)}`, {
          method: 'PUT',
          credentials: 'include',
          headers: reqHeaders,
          body: formData
        }).catch(() => null);
        if (!updateRes || !updateRes.ok) {
          updateRes = await fetch(`${base}/ads/${encodeURIComponent(editAdId)}`, {
            method: 'PUT',
            credentials: 'include',
            headers: reqHeaders,
            body: formData
          });
        }

        if (updateRes.status === 401) {
          try {
            const me = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
            if (me.status === 401) {
              console.warn('Token truly expired, auto clearing...');
              ['token','accessToken','authToken','adminToken','jwt'].forEach(k => {
                try { localStorage.removeItem(k); } catch(e){}
                try { sessionStorage.removeItem(k); } catch(e){}
              });
              window.location.href = 'login.html?expired=1&redirect=' + encodeURIComponent(`elan-yerlesdir.html?edit=${editAdId}`);
              throw new Error('Sessiya bitib, login səhifəsinə yönləndirilir...');
            }
          } catch(e) {
            if (e.message && e.message.includes('login səhifəsinə')) throw e;
          }
        }

        if (!updateRes.ok) {
          const txt = await updateRes.text().catch(() => '');
          let errMsg = txt;
          try { const d = JSON.parse(txt); errMsg = d.message || txt; } catch (e) {}
          throw new Error(errMsg.slice(0, 200) || 'Elan yenilənmə xətası');
        }

        alert('Elanınız uğurla yeniləndi! Kabinənizə yönləndirilirsiniz…');
        window.location.href = 'cabinet.html';

      } else {
        if (btnSpan) btnSpan.textContent = 'Elan göndərilir…';

        formData.append('sellerType', isStore ? 'store' : 'personal');
        if (isStore && storeId) formData.append('store', storeId);

        let response = await fetch(`${base}/listings`, {
          method: 'POST',
          credentials: 'include',
          headers: reqHeaders,
          body: formData
        }).catch(() => null);
        if (!response || !response.ok) {
          response = await fetch(`${base}/ads`, {
            method: 'POST',
            credentials: 'include',
            headers: reqHeaders,
            body: formData
          });
        }

        if (response.status === 401) {
          try {
            const me = await fetch(`${base}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
            if (me.status === 401) {
              console.warn('Token truly expired, auto clearing...');
              ['token','accessToken','authToken','adminToken','jwt'].forEach(k => {
                try { localStorage.removeItem(k); } catch(e){}
                try { sessionStorage.removeItem(k); } catch(e){}
              });
              window.location.href = 'login.html?expired=1&redirect=elan-yerlesdir.html';
              throw new Error('Sessiya bitib, login səhifəsinə yönləndirilir...');
            }
          } catch(e) {
            if (e.message && e.message.includes('login səhifəsinə')) throw e;
          }
        }

        if (!response.ok) {
          const txt = await response.text().catch(() => '');
          let errMsg = txt;
          try { const d = JSON.parse(txt); errMsg = d.message || txt; } catch (e) {}
          throw new Error(errMsg.slice(0, 200) || 'Elan yerləşdirmə xətası');
        }

        alert('Elanınız uğurla göndərildi! Moderasiyadan keçdikdən sonra dərc ediləcək. Kabinənizə yönləndirilirsiniz…');
        window.location.href = 'cabinet.html';
      }

    } catch (err) {
      console.error('Ad create fetch error:', err);
      if (err && err.message && err.message.includes('login səhifəsinə')) {
        return;
      }
      alert('Xəta: ' + (err.message || 'Elan göndərilərkən xəta baş verdi.'));
      if (submitBtn) submitBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = originalTxt;
    }
  });
}
