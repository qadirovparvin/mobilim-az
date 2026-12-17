document.addEventListener('DOMContentLoaded', () => {
    // 1. Toggle active state on filter pills
    const filterGroups = document.querySelectorAll('.filter-btn-group');
    
    filterGroups.forEach(group => {
        const isMulti = group.classList.contains('color-multi');
        const pills = group.querySelectorAll('.filter-pill');
        
        pills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                e.preventDefault();
                
                if (isMulti) {
                    pill.classList.toggle('active');
                } else if (group.getAttribute('data-group') === 'category') {
                    pills.forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                } else {
                    // Tək seçim: hər kliklə YALNIZ kliklənən chip aktiv olur.
                    // (Köhnə "toggle off" məntiqi kliklənəni söndürüb default chip-i
                    //  aktivləşdirirdi — istifadəçiyə yanlış seçim kimi görünürdü.)
                    pills.forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                }

                // If this pill is a category button, immediately update visible sections, brands, models, and filter
                if (group.getAttribute('data-group') === 'category') {
                    const activeVal = pill.getAttribute('data-value') || '';
                    if (typeof updateVisibleFilterSections === 'function') updateVisibleFilterSections(activeVal);
                    if (typeof updateBrandOptions === 'function') updateBrandOptions(activeVal);
                    if (typeof window.filterAds === 'function') {
                        window.filterAds(activeVal || 'all');
                    }
                }

                updateActiveBadge();
                debouncedApply();
            });
        });
    });

    // 2. Filter Application Logic
    const applyBtn = document.querySelector('.btn-apply');
    const searchBtn = document.getElementById('searchBtn') || document.querySelector('.search-btn');
    const resetBtn = document.querySelector('.btn-reset');
    const searchInput = document.getElementById('searchInput') || document.querySelector('.search-options > input[type="text"]');

    // İstifadəçinin tətbiq olunmamış (debounce gözləyən) filter dəyişikliyi varmı.
    // API cavabı gələndə restoreAndApplyFilters köhnə URL vəziyyətini bərpa edib
    // istifadəçinin təzə klikini üzərinə yazmasın deyə istifadə olunur.
    let userChangePending = false;
    
    // Read current active filters
    function getActiveFilters() {
        const filters = {
            q: searchInput ? searchInput.value.trim() : '',
            category: (document.querySelector('.filter-btn-group[data-group="category"] .filter-pill.active')?.getAttribute('data-value')) ?? (new URLSearchParams(window.location.search).get('category') || ''),
            brand: document.getElementById('brandSelect')?.value || '',
            model: document.getElementById('modelSelect')?.value || '',
            minPrice: (document.getElementById('priceMin')?.value && !isNaN(parseFloat(document.getElementById('priceMin').value))) ? parseFloat(document.getElementById('priceMin').value) : null,
            maxPrice: (document.getElementById('priceMax')?.value && !isNaN(parseFloat(document.getElementById('priceMax').value))) ? parseFloat(document.getElementById('priceMax').value) : null,
            city: document.querySelector('select[data-filter="city"]')?.value || '',
            storage: document.querySelector('.filter-btn-group[data-group="memory"] .filter-pill.active')?.getAttribute('data-value') || '',
            memory: document.querySelector('.filter-btn-group[data-group="memory"] .filter-pill.active')?.getAttribute('data-value') || '',
            ram: document.querySelector('.filter-btn-group[data-group="ram"] .filter-pill.active')?.getAttribute('data-value') || '',
            screen: document.querySelector('.filter-btn-group[data-group="screen"] .filter-pill.active')?.getAttribute('data-value') || '',
            battery: document.querySelector('.filter-btn-group[data-group="battery"] .filter-pill.active')?.getAttribute('data-value') || '',
            fingerprint: document.querySelector('.filter-btn-group[data-group="fingerprint"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            nfc: document.querySelector('.filter-btn-group[data-group="nfc"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            waterproof: document.querySelector('.filter-btn-group[data-group="waterproof"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            expandable: document.querySelector('.filter-btn-group[data-group="expandable"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            condition: document.querySelector('.filter-btn-group[data-group="condition"] .filter-pill.active')?.getAttribute('data-value') || 'both',
            delivery: document.querySelector('.filter-btn-group[data-group="delivery"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            seller: document.querySelector('.filter-btn-group[data-group="seller"] .filter-pill.active')?.getAttribute('data-value') || 'any',
            sort: document.getElementById('sortingOptions')?.value || (new URLSearchParams(window.location.search).get('sort') || new URLSearchParams(window.location.search).get('sortBy') || ''),
            colors: Array.from(document.querySelectorAll('.filter-btn-group[data-group="color"] .filter-pill.active')).map(btn => btn.getAttribute('data-value')).filter(Boolean)
        };
        return filters;
    }


    function escapeHtml(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));
    }

    function triggerSearchLoading() {
        const btn = document.getElementById('searchBtn') || document.querySelector('.search-btn');
        if (btn) {
            const orig = btn.textContent;
            const lang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
            const searchingText = (window.translations?.[lang]?.['searching']) || (lang.includes('RU') ? 'Поиск...' : (lang.includes('EN') ? 'Searching...' : 'Axtarılır...'));
            btn.textContent = searchingText;
            btn.disabled = true;
            setTimeout(() => {
                btn.textContent = orig;
                btn.disabled = false;
            }, 500);
        }
    }

    function showSearchFeedback(query, count) {
        let infoEl = document.getElementById('search-results-info');
        if (!infoEl) {
            infoEl = document.createElement('div');
            infoEl.id = 'search-results-info';
            infoEl.style.cssText = 'padding:12px; background:#f3f4f6; border-radius:8px; margin:16px 0; display:none;';
            const target = document.querySelector('.catalog-section') || 
                           document.querySelector('.all-ads-section') || 
                           document.querySelector('.all-ads-container');
            if (target) {
                target.parentNode.insertBefore(infoEl, target);
            }
        }
        if (!infoEl) return;

        const cleanQ = (query || '').trim();
        if (!cleanQ) {
            infoEl.style.display = 'none';
            infoEl.innerHTML = '';
            return;
        }

        const lang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
        const isRu = lang === 'RUS' || lang === 'RU';
        const isEng = lang === 'ENG' || lang === 'EN';

        const clearBtnText = isRu ? '✕ Очистить' : (isEng ? '✕ Clear' : '✕ Təmizlə');
        const clearBtnTitle = isRu ? 'Очистить поиск' : (isEng ? 'Clear search' : 'Axtarışı təmizlə');

        if (count > 0) {
            const foundText = isRu 
                ? `✓ Найдено ${count} объявлений по запросу "${escapeHtml(cleanQ)}"`
                : (isEng ? `✓ Found ${count} ads for "${escapeHtml(cleanQ)}"` : `✓ ${count} elan tapıldı "${escapeHtml(cleanQ)}" üçün`);

            infoEl.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                    <span style="font-weight:600; color:var(--text-primary, #111827);">${foundText}</span>
                    <button type="button" class="btn-clear-search" id="clearSearchFeedbackBtn" style="background:#e5e7eb; border:none; border-radius:6px; padding:4px 10px; font-size:13px; font-weight:600; color:#374151; cursor:pointer; display:inline-flex; align-items:center; gap:4px;" title="${clearBtnTitle}">
                        ${clearBtnText}
                    </button>
                </div>
            `;
            infoEl.style.display = 'block';
        } else {
            const notFoundText = isRu 
                ? 'Ничего не найдено, попробуйте другое ключевое слово' 
                : (isEng ? 'Nothing found, try another keyword' : 'Heç nə tapılmadı, başqa açar söz yoxlayın');

            infoEl.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                    <span style="font-weight:500; color:#dc2626;">${notFoundText}</span>
                    <button type="button" class="btn-clear-search" id="clearSearchFeedbackBtn" style="background:#e5e7eb; border:none; border-radius:6px; padding:4px 10px; font-size:13px; font-weight:600; color:#374151; cursor:pointer; display:inline-flex; align-items:center; gap:4px;" title="${clearBtnTitle}">
                        ${clearBtnText}
                    </button>
                </div>
            `;
            infoEl.style.display = 'block';
        }

        const clearBtn = infoEl.querySelector('#clearSearchFeedbackBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', (e) => {
                e.preventDefault();
                clearSearchAndShowAll();
            });
        }

        const catalogTarget = document.querySelector('.catalog-section') || 
                              document.querySelector('.all-ads-section') || 
                              infoEl;
        if (catalogTarget) {
            catalogTarget.scrollIntoView({ behavior: 'smooth' });
        }
    }

    function clearSearchAndShowAll() {
        if (searchInput) searchInput.value = '';
        const otherInputs = document.querySelectorAll('#searchInput, .search-options > input[type="text"]');
        otherInputs.forEach(i => { i.value = ''; });

        const infoEl = document.getElementById('search-results-info');
        if (infoEl) {
            infoEl.style.display = 'none';
            infoEl.innerHTML = '';
        }

        const url = new URL(window.location.href);
        url.searchParams.delete('q');
        url.searchParams.delete('search');
        window.history.pushState({}, '', url.toString());

        if (typeof window.reloadAllAds === 'function') {
            window.reloadAllAds();
        } else if (typeof window.searchAdsFromAPI === 'function') {
            window.searchAdsFromAPI('');
        } else {
            applyFilters();
        }
    }

    window.showSearchFeedback = showSearchFeedback;
    window.clearSearchAndShowAll = clearSearchAndShowAll;

    // Apply Filter Function
    function applyFilters() {
        const filters = getActiveFilters();
        const urlParams = new URLSearchParams();

        if (filters.q) urlParams.set('q', filters.q);
        Object.keys(filters).forEach(key => {
            if (key === 'q' || key === 'colors') return;
            let val = filters[key];
            // Qeyd: isFinite yoxlaması YOXDUR — string dəyərlər (brand=Samsung, city=Bakı)
            // URL-ə yazılmalıdır, əks halda paylaşıla bilən linklər işləmir
            if (val !== null && val !== undefined && val !== '' && val !== 'any' && val !== 'both' && val !== '0' && val !== 0 && val !== 'Infinity' && val !== Infinity) {
                urlParams.set(key, val);
            }
        });
        if (filters.colors && filters.colors.length) {
            urlParams.set('color', filters.colors.join(','));
        }
        if (filters.sort) {
            urlParams.set('sort', filters.sort);
            urlParams.set('sortBy', filters.sort);
        }
        
        const paramStr = urlParams.toString();
        window.history.pushState({}, '', `${window.location.pathname}${paramStr ? '?' + paramStr : ''}`);
        // URL artıq cari UI vəziyyəti ilə sinxrondur — gələn API cavabı bərpa edə bilər
        userChangePending = false;

        // If there's an API search function available, fetch from API first; fallback to client-side only on failure
        if (typeof window.searchAdsFromAPI === 'function') {
            window.searchAdsFromAPI(filters).then((res) => {
                // Server-side filtering succeeded, DOM already updated with server data
                const count = (res && typeof res.count === 'number') ? res.count : document.querySelectorAll('#catalog .listing-card, #catalog .elan-card, #catalog .product-card, #catalog .item-card, .all-listings-container .listing-card, .all-listings-container .elan-card, .all-ads-container .elan-card, .all-ads-container .ad-card').length;
                showSearchFeedback(filters.q, count);
            }).catch((err) => {
                console.warn('Server search failed, applying client-side fallback:', err);
                applyClientFilters(filters);
            });
            return;
        }

        applyClientFilters(filters);
    }

    // Client-side filtering of rendered cards (catalog only, never VIP)
    function applyClientFilters(filters) {
        filters = filters || getActiveFilters();
        const adCards = document.querySelectorAll('#catalog .listing-card, #catalog .elan-card, #catalog .product-card, #catalog .item-card, #catalog .ad-card, .all-listings-container .listing-card, .all-listings-container .elan-card, .all-ads-container .elan-card, .all-ads-container .ad-card, #phone-ads-container .listing-card, #phone-ads-container .elan-card, #phone-ads-container .ad-card');
        
        let visibleCount = 0;
        
        adCards.forEach(card => {
            let matches = true;
            
            // Category check
            const isAllCat = !filters.category || filters.category === 'all' || filters.category === 'any' || filters.category === 'both' || filters.category.toLowerCase() === 'hamısı' || filters.category.toLowerCase() === 'hamisi';
            if (matches && !isAllCat) {
                const cardCat = (card.getAttribute('data-category') || '').toLowerCase().trim();
                const filterCat = filters.category.toLowerCase().trim();
                const catAliases = {
                    phone: ['phone', 'telefon', 'telefonlar'],
                    telefon: ['phone', 'telefon', 'telefonlar'],
                    tablet: ['tablet', 'planşet', 'planset', 'planşetlər'],
                    'planşet': ['tablet', 'planşet', 'planset', 'planşetlər'],
                    planset: ['tablet', 'planşet', 'planset', 'planşetlər'],
                    headphone: ['headphone', 'qulaqlıq', 'qulaqliq', 'qulaqcıqlar'],
                    'qulaqlıq': ['headphone', 'qulaqlıq', 'qulaqliq', 'qulaqcıqlar'],
                    qulaqliq: ['headphone', 'qulaqlıq', 'qulaqliq', 'qulaqcıqlar'],
                    accessory: ['accessory', 'aksesuar', 'aksessuar', 'saat', 'watch', 'aksesuarlar', 'telefon aksessuarları'],
                    aksesuar: ['accessory', 'aksesuar', 'aksessuar', 'saat', 'watch', 'aksesuarlar', 'telefon aksessuarları']
                };
                const allowed = catAliases[filterCat] || [filterCat];
                if (!allowed.includes(cardCat) && cardCat !== filterCat) matches = false;
            }
            
            // Keyword search check against full card content
            const q = (filters.q || '').toLowerCase().trim();
            if (q) {
                const searchText = card.textContent.toLowerCase();
                if (!searchText.includes(q)) {
                    card.style.display = 'none';
                    const targetItem = card.closest('a') || card;
                    targetItem.style.display = 'none';
                    return;
                }
            }
            
            // Helper function to check equality if filter is provided
            const exactCheck = (filterVal, attrVal) => {
                if (!filterVal || filterVal === 'any' || filterVal === 'both') return true;
                return filterVal.toLowerCase() === (attrVal || '').toLowerCase();
            };

            const memoryCheck = (filterVal, attrVal) => {
                if (!filterVal || filterVal === 'any' || filterVal === 'both') return true;
                const attr = (attrVal || '').toLowerCase();
                const num = parseInt(attr.replace(/[^0-9]/g, ''), 10);
                if (filterVal === '1024+') {
                    // "1 TB+" — 1 TB, 2 TB və köhnə "512 GB-dan çox" seçimi olan elanlar da daxildir
                    if (attr.includes('1024') || attr.includes('1 tb') || attr.includes('1tb') || attr.includes('2 tb') || attr.includes('2tb') || attr.includes('512-den-cox') || attr.includes('512+')) return true;
                    return !isNaN(num) && num >= 1024;
                }
                if (filterVal === 'below-64') {
                    // Köhnə "64 GB-dan az" seçimi olan elanlar da bu filtrə düşməlidir
                    if (attr.includes('64-dan-az') || attr.includes('below-64')) return true;
                    return !isNaN(num) && num < 64;
                }
                if (filterVal === '512+') {
                    // 512 GB, 1 TB, 2 TB və köhnə "512 GB-dan çox" seçimi
                    if (attr.includes('512-den-cox') || attr.includes('512+')) return true;
                    return (!isNaN(num) && num >= 512) || attr.includes('1 tb') || attr.includes('1tb') || attr.includes('2 tb') || attr.includes('2tb');
                }
                const filterNum = parseInt(filterVal.replace(/[^0-9]/g, ''), 10);
                if (!isNaN(filterNum) && !isNaN(num)) {
                    return num === filterNum;
                }
                return attr.includes(filterVal.toLowerCase());
            };

            const ramCheck = (filterVal, attrVal) => {
                if (!filterVal || filterVal === 'any' || filterVal === 'both') return true;
                const attr = (attrVal || '').toLowerCase();
                const num = parseInt(attr.replace(/[^0-9]/g, ''), 10);
                // "16 GB+" — 16 və daha yuxarı (24, 32, köhnə "16-dan-cox" daxil)
                if (filterVal === '16+') {
                    if (attr.includes('16-dan-cox') || attr.includes('16+')) return true;
                    return !isNaN(num) && num >= 16;
                }
                const filterNum = parseInt(filterVal.replace(/[^0-9]/g, ''), 10);
                if (!isNaN(filterNum) && !isNaN(num)) {
                    return num === filterNum;
                }
                return attr.includes(filterVal.toLowerCase());
            };
            
            // Basic checks
            // "Digər markalar" — kataloqda olmayan (custom) brend elanları göstər
            const normCatForOther = normalizeCategoryKey(filters.category || '');
            const knownBrandsForOther = (normCatForOther && CATEGORY_CATALOG[normCatForOther])
                ? CATEGORY_CATALOG[normCatForOther].brands.filter(b => b !== 'other')
                : getAllBrands().filter(b => b !== 'other');
            const cardBrandOther = (card.getAttribute('data-brand') || '').toLowerCase().trim();

            if (matches && filters.brand === 'other') {
                if (!cardBrandOther || knownBrandsForOther.some(b => b.toLowerCase() === cardBrandOther)) matches = false;
            } else if (matches && !exactCheck(filters.brand, card.getAttribute('data-brand'))) {
                matches = false;
            }

            if (matches && filters.model === 'other') {
                // "Digər modellər" — kataloqda olmayan (custom) model adları
                const cardModelOther = (card.getAttribute('data-model') || '').toLowerCase().trim();
                const cardTitleOther = (card.querySelector('.product-title, .elan-title')?.textContent || '').toLowerCase();
                const standardModels = getStandardModelsForBrand(
                    (filters.brand && filters.brand !== 'other') ? filters.brand : '',
                    normCatForOther
                );
                const isStandardModel = standardModels.some((m) => {
                    const ml = m.toLowerCase();
                    return cardModelOther === ml || cardModelOther.includes(ml) || cardTitleOther.includes(ml);
                });
                if (isStandardModel) matches = false;
            } else if (matches && filters.model && filters.model !== 'other') {
                const cardModel = (card.getAttribute('data-model') || '').toLowerCase();
                const filterModel = filters.model.toLowerCase();
                const cardTitle = (card.querySelector('.product-title, .elan-title')?.textContent || '').toLowerCase();
                if (!cardModel.includes(filterModel) && !cardTitle.includes(filterModel)) {
                    matches = false;
                }
            }
            if (matches && !exactCheck(filters.city, card.getAttribute('data-city'))) matches = false;
            if (matches && !memoryCheck(filters.memory, card.getAttribute('data-memory'))) matches = false;
            if (matches && !ramCheck(filters.ram, card.getAttribute('data-ram'))) matches = false;
            if (matches && !exactCheck(filters.screen, card.getAttribute('data-screen'))) matches = false;
            if (matches && !exactCheck(filters.battery, card.getAttribute('data-battery'))) matches = false;
            if (matches && !exactCheck(filters.fingerprint, card.getAttribute('data-fingerprint'))) matches = false;
            if (matches && !exactCheck(filters.nfc, card.getAttribute('data-nfc'))) matches = false;
            if (matches && !exactCheck(filters.waterproof, card.getAttribute('data-waterproof'))) matches = false;
            if (matches && !exactCheck(filters.expandable, card.getAttribute('data-expandable'))) matches = false;
            if (matches && !exactCheck(filters.condition, card.getAttribute('data-condition'))) matches = false;
            if (matches && !exactCheck(filters.delivery, card.getAttribute('data-delivery'))) matches = false;
            if (matches && !exactCheck(filters.seller, card.getAttribute('data-seller'))) matches = false;
            
            // Pricing Check (strict numeric check to avoid '' > 0 comparison bug)
            if (matches) {
                const priceMatch = (card.getAttribute('data-price') || '').replace(/[^0-9]/g, '');
                if (priceMatch) {
                    const price = parseFloat(priceMatch);
                    if (typeof filters.minPrice === 'number' && !isNaN(filters.minPrice) && price < filters.minPrice) {
                        matches = false;
                    }
                    if (typeof filters.maxPrice === 'number' && !isNaN(filters.maxPrice) && price > filters.maxPrice) {
                        matches = false;
                    }
                }
            }
            
            // Color Array Check
            if (matches && filters.colors.length > 0) {
                const cardColor = card.getAttribute('data-color');
                if (!filters.colors.includes(cardColor)) {
                    matches = false;
                }
            }
            
            // Display toggle
            const targetItem = card.closest('a') || card;
            if (matches) {
                targetItem.style.display = ''; 
                visibleCount++;
            } else {
                targetItem.style.display = 'none';
            }
        });

        // Ensure catalog container display is grid, not none
        const catalogContainer = document.getElementById('catalog') || 
                                 document.querySelector('.phone-grid') || 
                                 document.getElementById('phone-ads-container') || 
                                 document.querySelector('.all-ads-container');
        if (catalogContainer) catalogContainer.style.display = 'grid';

        // Ensure Kataloq button remains visible
        const catalogBtns = document.querySelectorAll('#catalogBtn, .catalog-btn, .catalog-button, .btn-katalog');
        catalogBtns.forEach(btn => {
            btn.style.display = 'inline-flex';
            btn.style.visibility = 'visible';
            btn.style.opacity = '1';
            const wrapper = btn.closest('.catalog-wrapper, .catalog-dropdown');
            if (wrapper) {
                wrapper.style.display = 'inline-block';
                wrapper.style.visibility = 'visible';
                wrapper.style.opacity = '1';
            }
        });

        console.log(`Matched ads: ${visibleCount}`);
        if (filters.sort && typeof window.sortAds === 'function') {
            window.sortAds(filters.sort);
        }
        showSearchFeedback(filters.q, visibleCount);
        
        // Update Filter Badge
        updateActiveBadge();
    }

    const FILTER_TRANSLATIONS = {
        AZ: {
            allModels: 'Bütün modellər',
            selectBrand: 'Əvvəlcə marka seçin',
            otherModel: 'Digər modellər',
            allBrands: 'Bütün markalar',
            otherBrand: 'Digər markalar',
            filterWord: 'filtr',
            // Növ qrupu adları (Qulaqlıq tipləri + Aksesuar növləri) — AZ = dəyərin özü
            brandLabels: {}
        },
        ENG: {
            allModels: 'All models',
            selectBrand: 'Select brand first',
            otherModel: 'Other models',
            allBrands: 'All brands',
            otherBrand: 'Other brands',
            filterWord: 'filters',
            brandLabels: {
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
                'Avtomobil aksesuarı': 'Car accessories'
            }
        },
        RUS: {
            allModels: 'Все модели',
            selectBrand: 'Сначала выберите марку',
            otherModel: 'Другие модели',
            allBrands: 'Все марки',
            otherBrand: 'Другие марки',
            filterWord: 'фильтра',
            brandLabels: {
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
                'Avtomobil aksesuarı': 'Автоаксессуары'
            }
        }
    };

    // Növ qrupu dəyəri göstərilən dilə tərcümə edir (value AZ qalır — backend üçün)
    function brandDisplayLabel(value, t) {
        const labels = t.brandLabels || {};
        return labels[value] || value;
    }

    function getFilterLang() {
        let lang = (localStorage.getItem('lang') || 'AZ').trim().toUpperCase();
        if (lang === 'RU') lang = 'RUS';
        if (lang === 'EN') lang = 'ENG';
        return lang;
    }

    function getFilterI18n() {
        const lang = getFilterLang();
        return FILTER_TRANSLATIONS[lang] || FILTER_TRANSLATIONS.AZ;
    }

    function updateActiveBadge() {
        const badge = document.getElementById('filterBadge');
        if (!badge) return;
        
        const filters = getActiveFilters();
        let count = 0;
        if (filters.category) count++;
        if (filters.brand) count++;
        if (filters.city) count++;
        // Qiymət aralığı: yalnız həqiqətən daxil edilmiş rəqəm filtr sayılır
        // (null < Infinity = true olduğu üçün köhnə kod badge-ə saxta "1" əlavə edirdi)
        const hasMinPrice = typeof filters.minPrice === 'number' && isFinite(filters.minPrice) && filters.minPrice > 0;
        const hasMaxPrice = typeof filters.maxPrice === 'number' && isFinite(filters.maxPrice);
        if (hasMinPrice || hasMaxPrice) count++;
        // "any"/"both" = filtr tətbiq olunmayıb → badge-də sayılmamalıdır
        const isReal = v => !!v && v !== 'any' && v !== 'both';
        if (isReal(filters.memory)) count++;
        if (isReal(filters.ram)) count++;
        if (isReal(filters.screen)) count++;
        if (isReal(filters.battery)) count++;
        if (filters.fingerprint !== 'any') count++;
        if (filters.nfc !== 'any') count++;
        if (filters.waterproof !== 'any') count++;
        if (filters.expandable !== 'any') count++;
        if (filters.condition !== 'both') count++;
        if (filters.delivery !== 'any') count++;
        if (filters.seller !== 'any') count++;
        count += filters.colors.length;
        
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline-flex' : 'none';
        
        // Let's populate filter chips as well
        const chipsContainer = document.getElementById('filterChips');
        const activeFiltersWrapper = document.getElementById('activeFiltersContainer');
        if (chipsContainer && activeFiltersWrapper) {
            chipsContainer.innerHTML = '';
            // Basic representation
            if (count > 0) {
                activeFiltersWrapper.style.display = 'block';
                const chip = document.createElement('span');
                chip.className = 'active-chip';
                const t = getFilterI18n();
                const lang = getFilterLang();
                const filterWord = (lang === 'ENG' && count === 1) ? 'filter' : t.filterWord;
                chip.innerHTML = `${count} ${filterWord} <i class="fas fa-times clear-all-btn" style="cursor:pointer;margin-left:5px;"></i>`;
                chip.querySelector('.clear-all-btn').onclick = resetFilters;
                chipsContainer.appendChild(chip);
            } else {
                activeFiltersWrapper.style.display = 'none';
            }
        }
    }

    function resetFilters() {
        // Gözləyən debounce/apply-i ləğv et ki, sıfırlamadan dərhal sonra
        // köhnə seçimlərlə ikinci dəfə apply olunmasın
        if (debouncedApplyRaw && typeof debouncedApplyRaw.cancel === 'function') debouncedApplyRaw.cancel();
        userChangePending = false;

        if (searchInput) searchInput.value = '';
        const brandSelect = document.getElementById('brandSelect');
        const modelSelect = document.getElementById('modelSelect');
        if (brandSelect) brandSelect.value = '';
        if (modelSelect) modelSelect.value = '';
        const citySelect = document.querySelector('select[data-filter="city"]');
        if (citySelect) citySelect.value = '';
        if (document.getElementById('priceMin')) document.getElementById('priceMin').value = '';
        if (document.getElementById('priceMax')) document.getElementById('priceMax').value = '';

        // Bütün seçim düymələri (kateqoriya, yaddaş, NFC, vəziyyət, rəng və s.)
        document.querySelectorAll('.filter-pill.active').forEach(pill => pill.classList.remove('active'));

        // URL-i filterlərdən təmizlə — updateVisibleFilterSections/getActiveCategory
        // köhnə ?category=... dəyərini URL-dən oxumamalıdır
        window.history.pushState({}, '', window.location.pathname);

        // Neytral vəziyyət: "Hamısı"/"Fərqi yoxdur" da daxil heç bir seçim aktiv deyil
        if (typeof updateModelOptions === 'function') updateModelOptions('');
        if (typeof updateVisibleFilterSections === 'function') updateVisibleFilterSections('');
        if (typeof updateBrandOptions === 'function') updateBrandOptions('');

        // Badge və "Aktiv filtrlər" chip-lərini dərhal yenilə
        // (köhnə "N filtr ✕" chip-i ekranda qalmasın)
        updateActiveBadge();

        // Reload all ads from API and reset client-side filters
        if (window.reloadAllAds) {
            window.reloadAllAds();
        } else {
            applyFilters();
        }
    }

    function debounce(fn, ms) {
        let t;
        const debounced = (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), ms);
        };
        debounced.cancel = () => {
            clearTimeout(t);
            t = null;
        };
        return debounced;
    }

    const debouncedApplyRaw = debounce(() => { applyFilters(); }, 400);
    const debouncedApply = (...args) => {
        userChangePending = true;
        debouncedApplyRaw(...args);
    };

    // Attach events
    if (applyBtn) applyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        applyFilters();
        if (window.innerWidth <= 768) {
            const fb = document.getElementById('filterBody') || document.querySelector('.filter-panel');
            if (fb) {
                fb.classList.remove('active');
                fb.classList.remove('open');
            }
        }
    });
    if (searchBtn) searchBtn.addEventListener('click', (e) => { e.preventDefault(); triggerSearchLoading(); applyFilters(); });
    if (resetBtn) resetBtn.addEventListener('click', (e) => { e.preventDefault(); resetFilters(); });
    if (searchInput) {
        searchInput.addEventListener('input', debouncedApply);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                triggerSearchLoading();
                applyFilters();
            }
        });
    }

    const priceMin = document.getElementById('priceMin');
    const priceMax = document.getElementById('priceMax');
    const brandSelect = document.getElementById('brandSelect');
    const modelSelect = document.getElementById('modelSelect');

    const CATEGORY_CATALOG = {
        Telefon: {
            brands: ['Apple', 'Samsung', 'Xiaomi', 'Huawei', 'OPPO', 'Vivo', 'Honor', 'Realme', 'Nokia', 'other'],
            models: {
                Apple: [
                    'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
                    'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
                    'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
                    'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
                    'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
                    'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11',
                    'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X',
                    'iPhone SE (3rd gen)', 'iPhone SE (2nd gen)',
                    'iPhone 8 Plus', 'iPhone 8', 'iPhone 7 Plus', 'iPhone 7',
                    // Elan forması ilə uyğunluq: Apple brendinə iPad-lər də daxildir
                    'iPad Pro', 'iPad Air', 'iPad mini', 'iPad'
                ],
                Samsung: [
                    'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25',
                    'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
                    'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE',
                    'Galaxy S22 Ultra', 'Galaxy S22+', 'Galaxy S22',
                    'Galaxy S21 Ultra', 'Galaxy S21+', 'Galaxy S21',
                    'Galaxy Z Fold 6', 'Galaxy Z Fold 5', 'Galaxy Z Fold 4',
                    'Galaxy Z Flip 6', 'Galaxy Z Flip 5', 'Galaxy Z Flip 4',
                    'Galaxy A55', 'Galaxy A54', 'Galaxy A53', 'Galaxy A52',
                    'Galaxy A35', 'Galaxy A34', 'Galaxy A33',
                    'Galaxy A15', 'Galaxy A14', 'Galaxy A13',
                    'Galaxy M55', 'Galaxy M54', 'Galaxy M34',
                    'Galaxy Note 20 Ultra', 'Galaxy Note 20'
                ],
                Xiaomi: [
                    'Xiaomi 14 Ultra', 'Xiaomi 14 Pro', 'Xiaomi 14',
                    'Xiaomi 13 Ultra', 'Xiaomi 13 Pro', 'Xiaomi 13',
                    'Xiaomi 12 Pro', 'Xiaomi 12', 'Xiaomi 12 Lite',
                    'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13',
                    'Redmi Note 12 Pro+', 'Redmi Note 12 Pro', 'Redmi Note 12',
                    'Redmi 13C', 'Redmi 12', 'Redmi 10C',
                    'POCO X6 Pro', 'POCO X6', 'POCO X5 Pro', 'POCO X5',
                    'POCO M6 Pro', 'POCO M5', 'POCO F5 Pro', 'POCO F5'
                ],
                Huawei: [
                    'Pura 70 Ultra', 'Pura 70 Pro+', 'Pura 70 Pro', 'Pura 70',
                    'Mate 60 Pro+', 'Mate 60 Pro', 'Mate 60',
                    'P60 Pro', 'P60 Art', 'P60', 'P50 Pro', 'P50',
                    'Nova 12 Pro', 'Nova 12 Ultra', 'Nova 12',
                    'Nova 11 Pro', 'Nova 11 Ultra', 'Nova 11',
                    'Nova 10 Pro', 'Nova 10 SE', 'Y90', 'Y72', 'Y62'
                ],
                OPPO: [
                    'Find X8 Pro', 'Find X8', 'Find X7 Ultra', 'Find X7',
                    'Find X6 Pro', 'Find X6',
                    'Reno 12 Pro', 'Reno 12 F', 'Reno 12',
                    'Reno 11 Pro', 'Reno 11 F', 'Reno 11',
                    'Reno 10 Pro+', 'Reno 10 Pro', 'Reno 10',
                    'A3 Pro', 'A3', 'A78', 'A77', 'A55'
                ],
                Vivo: [
                    'X100 Ultra', 'X100 Pro', 'X100',
                    'X90 Pro', 'X90',
                    'V30 Pro', 'V30 Lite', 'V30',
                    'V29 Pro', 'V29 Lite', 'V29',
                    'V27 Pro', 'V27 Lite', 'V27',
                    'Y200 Pro', 'Y200', 'Y100', 'Y78', 'Y55', 'Y36'
                ],
                Honor: [
                    'Magic 6 Pro', 'Magic 6 Ultimate', 'Magic 6',
                    'Magic 5 Pro', 'Magic 5 Ultimate', 'Magic 5',
                    '90 Smart', '90', '90 Pro',
                    'X9b', 'X8b', 'X7b',
                    'Play 8T', 'Play 7T', 'Play 6T'
                ],
                Realme: [
                    'GT 6T', 'GT 6', 'GT 5 Pro', 'GT 5',
                    '12 Pro+ 5G', '12 Pro 5G', '12 5G',
                    '11 Pro+ 5G', '11 Pro 5G', '11 5G',
                    'C67', 'C55', 'C53', 'C35', 'C33',
                    'Narzo 70 Pro', 'Narzo 60 Pro', 'Narzo 50'
                ],
                Nokia: [
                    'Nokia G42', 'Nokia G22', 'Nokia G21', 'Nokia G11',
                    'Nokia C32', 'Nokia C22', 'Nokia C12', 'Nokia C12+',
                    'Nokia XR21', 'Nokia XR20', 'Nokia 5710 XpressAudio'
                ]
            },
            hiddenSections: []
        },

        Planşet: {
            brands: ['Apple', 'Samsung', 'Xiaomi', 'Huawei', 'Lenovo', 'OPPO', 'other'],
            models: {
                Apple: [
                    'iPad Pro 13" (M4)', 'iPad Pro 11" (M4)',
                    'iPad Pro 13" (M2)', 'iPad Pro 11" (M2)',
                    'iPad Air 13" (M2)', 'iPad Air 11" (M2)',
                    'iPad Air (M1)', 'iPad Air (5th gen)',
                    'iPad mini 7', 'iPad mini 6',
                    'iPad (10th gen)', 'iPad (9th gen)', 'iPad (8th gen)'
                ],
                Samsung: [
                    'Galaxy Tab S9 Ultra', 'Galaxy Tab S9+', 'Galaxy Tab S9', 'Galaxy Tab S9 FE',
                    'Galaxy Tab S8 Ultra', 'Galaxy Tab S8+', 'Galaxy Tab S8',
                    'Galaxy Tab S7 FE', 'Galaxy Tab S7+', 'Galaxy Tab S7',
                    'Galaxy Tab A9+', 'Galaxy Tab A9', 'Galaxy Tab A8', 'Galaxy Tab A7 Lite'
                ],
                Xiaomi: [
                    'Xiaomi Pad 6S Pro', 'Xiaomi Pad 6 Pro', 'Xiaomi Pad 6',
                    'Xiaomi Pad 5 Pro', 'Xiaomi Pad 5',
                    'Redmi Pad SE', 'Redmi Pad Pro', 'Redmi Pad'
                ],
                Huawei: [
                    'MatePad Pro 13.2"', 'MatePad Pro 11"',
                    'MatePad 11.5" S', 'MatePad 11.5"', 'MatePad 11"',
                    'MatePad SE 11"', 'MatePad SE 10.4"',
                    'MatePad T10s', 'MatePad T10'
                ],
                Lenovo: [
                    'Tab P12 Pro', 'Tab P12', 'Tab P11 Pro Gen 2',
                    'Tab P11 Gen 2', 'Tab P11', 'Tab M10 Plus Gen 3',
                    'Tab M10 HD Gen 2', 'Tab M8 Gen 3'
                ],
                OPPO: [
                    'Pad 2', 'Pad Air 2', 'Pad Air'
                ]
            },
            hiddenSections: ['fingerprint']
        },

        Qulaqlıq: {
            brands: ['Apple', 'Samsung', 'Sony', 'JBL', 'Xiaomi', 'Huawei', 'Baseus', 'other'],
            models: {
                Apple: [
                    'AirPods Pro 2', 'AirPods 4', 'AirPods 3', 'AirPods Max (USB-C)', 'AirPods Max', 'AirPods Pro', 'AirPods 2'
                ],
                Samsung: [
                    'Galaxy Buds3 Pro', 'Galaxy Buds3', 'Galaxy Buds2 Pro', 'Galaxy Buds2',
                    'Galaxy Buds FE', 'Galaxy Buds Live'
                ],
                Sony: [
                    'WH-1000XM5', 'WH-1000XM4', 'WH-CH720N', 'WH-CH520',
                    'WF-1000XM5', 'WF-1000XM4', 'LinkBuds S', 'LinkBuds Open'
                ],
                JBL: [
                    'Tune 770NC', 'Tune 760NC', 'Tune 670NC', 'Tune 520BT',
                    'Live Pro 2', 'Live Flex', 'Vibe Beam', 'Free NC+'
                ],
                Xiaomi: [
                    'Buds 5 Pro', 'Buds 5', 'Buds 4 Pro', 'Buds 4',
                    'Redmi Buds 6 Pro', 'Redmi Buds 6', 'Redmi Buds 5 Pro'
                ],
                Huawei: [
                    'FreeBuds Pro 3', 'FreeBuds Pro 2', 'FreeBuds 6i',
                    'FreeBuds 5i', 'FreeBuds SE 2', 'FreeLace Pro 2'
                ],
                Baseus: [
                    'Bowie EZ10', 'Bowie MA10', 'Bowie WM02',
                    'Encok W04', 'Encok H04'
                ]
            },
            hiddenSections: ['memory', 'ram', 'screen', 'fingerprint', 'expandable']
        },

        Korpus: {
            brands: ['Apple', 'Samsung', 'Xiaomi', 'Universal', 'other'],
            models: {
                Apple: [
                    'iPhone 16 seriyası üçün', 'iPhone 15 seriyası üçün',
                    'iPhone 14 seriyası üçün', 'iPhone 13 seriyası üçün',
                    'MagSafe korpus', 'Dəri korpus', 'Silikon korpus'
                ],
                Samsung: [
                    'Galaxy S seriyası üçün', 'Galaxy A seriyası üçün',
                    'Galaxy Z Fold/Flip üçün', 'Silikon korpus'
                ],
                Xiaomi: [
                    'Redmi üçün korpus', 'POCO üçün korpus'
                ],
                Universal: [
                    'iPhone 15/14/13 üçün korpus', 'iPhone 12/11 üçün korpus',
                    'Samsung S24/S23 üçün korpus', 'Samsung A seriyası üçün korpus',
                    'Xiaomi üçün korpus', 'Universal korpus', 'Şəffaf korpus',
                    'Dəri korpus', 'MagSafe korpus'
                ]
            },
            hiddenSections: ['memory', 'ram', 'screen', 'battery', 'fingerprint', 'nfc', 'waterproof', 'expandable']
        },

        Aksesuar: {
            // "Qulaqlıq" burada YOXDUR — ayrıca kateqoriyadır. Elan formasında
            // Aksesuar-ın marka sahəsi növ qruplarıdır (Şarj cihazı, Power Bank...),
            // ona görə filtdə də eyni növlər göstərilir ki, nəticə 0 olmasın.
            brands: ['Şarj cihazı', 'Kabellər', 'Qoruyucu örtük', 'Ekran qoruyucu', 'Power Bank', 'Simsiz şarj', 'Smart saat', 'Dinamik (speaker)', 'Mikrofon', 'USB hub / adapter', 'Tripod / Selfie stick', 'Oyun aksesuarı', 'Avtomobil aksesuarı', 'other'],
            models: {
                'Şarj cihazı': [
                    'Apple 20W USB-C', 'Apple 30W MagSafe', 'Apple 35W Dual',
                    'Samsung 25W Super Fast', 'Samsung 45W', 'Samsung 45W Power Adapter',
                    'Xiaomi 67W Turbo', 'Xiaomi 120W HyperCharge',
                    'Huawei 66W SuperCharge', 'Huawei 88W SuperCharge',
                    'Anker 65W GaN', 'Anker 30W Nano', 'Baseus 65W GaN',
                    'Belkin 30W', 'Hoco 20W', 'OPPO 33W SuperVOOC', 'Vivo 44W FlashCharge', 'Honor 66W SuperCharge'
                ],
                'Kabellər': [
                    'Lightning kabel', 'USB-C kabel', 'MicroUSB kabel',
                    'MagSafe kabel', 'Type-C to Lightning', 'USB-C to USB-C',
                    'USB-A to USB-C', 'HDMI kabel', 'Aux kabel', '3-in-1 kabel'
                ],
                'Qoruyucu örtük': [
                    'iPhone üçün keys', 'Samsung üçün keys',
                    'Xiaomi üçün keys', 'Huawei üçün keys',
                    'OPPO üçün keys', 'Vivo üçün keys',
                    'Universal keys', 'Flip keys', 'Şüşə keys', 'Silikon keys'
                ],
                'Ekran qoruyucu': [
                    'iPhone tempered glass', 'Samsung tempered glass',
                    'Xiaomi tempered glass', 'Huawei tempered glass',
                    'Universal ekran qoruyucu', 'Privacy (məxfilik) şüşə',
                    'Ceramic film', 'Hydrogel film'
                ],
                'Power Bank': [
                    'Xiaomi Power Bank 10000mAh', 'Xiaomi Power Bank 20000mAh',
                    'Anker PowerCore 10000', 'Anker PowerCore 20000', 'Anker MagGo',
                    'Samsung Power Bank 10000mAh',
                    'Baseus 20000mAh', 'Baseus 30000mAh', 'Baseus Blade 100W',
                    'Belkin BoostCharge 10000'
                ],
                'Simsiz şarj': [
                    'Apple MagSafe Charger', 'Samsung Wireless Charger Duo',
                    'Xiaomi Wireless 30W', 'Anker MagGo Wireless',
                    'Baseus Magnetic Wireless', '15W Qi şarj'
                ],
                'Smart saat': [
                    'Apple Watch Series 10', 'Apple Watch Ultra 2', 'Apple Watch SE 2',
                    'Samsung Galaxy Watch7', 'Samsung Galaxy Watch Ultra', 'Samsung Galaxy Watch FE',
                    'Xiaomi Watch S3', 'Xiaomi Redmi Watch 5', 'Huawei Watch GT 5',
                    'Huawei Watch Fit 3', 'Amazfit GTR 4'
                ],
                'Dinamik (speaker)': [
                    'JBL Go 3', 'JBL Clip 4', 'JBL Flip 6', 'JBL Charge 5',
                    'Sony SRS-XB13', 'Sony SRS-XB23', 'Sony SRS-XE200',
                    'Xiaomi Sound Pocket', 'Anker Soundcore Motion 300'
                ],
                'Mikrofon': [
                    'Boya BY-M1', 'Boya BY-MM1', 'Wireless lavalier mikrofon',
                    'Youtuber mikrofonu'
                ],
                'USB hub / adapter': [
                    'USB-C to HDMI adapter', 'USB-C 4-in-1 hub', 'USB-C 7-in-1 hub',
                    'OTG adapter', 'Lightning to USB adapter'
                ],
                'Tripod / Selfie stick': [
                    'Telefon tripodu', 'Selfie stick', 'Ring light + tripod',
                    'Maqnit telefoni tutacağı'
                ],
                'Oyun aksesuarı': [
                    'Mobil oyun pultu', 'PUBG trigger', 'Telefon soyuducusu'
                ],
                'Avtomobil aksesuarı': [
                    'Telefon maqnit tutacağı', 'Avtomobil şarj cihazı',
                    'Avtomobil telefon tutacağı', 'AUX adapter'
                ]
            },
            hiddenSections: ['memory', 'ram', 'screen', 'battery', 'fingerprint', 'nfc', 'expandable']
        }
    };

    // ── Kataloq sinxronizasiyası ─────────────────────────────────────────
    // catalog.js (window.MOBILIM_CATALOG) yüklənibsə, brend/model siyahılarını
    // oradan götürürük — tək mənbə, iki səhifə arasında fərq qalmır.
    // Aksesuar-ın brend məntiqi fərqli olduğu üçün (növ əsaslı) onu toxunmuruq.
    (function syncCatalogFromGlobal() {
        const globalCatalog = window.MOBILIM_CATALOG && window.MOBILIM_CATALOG.catalog;
        if (!globalCatalog) return;
        const isOtherValue = (value) => /^dig[əe]r\b/i.test(String(value || '').trim());

        Object.keys(CATEGORY_CATALOG).forEach((catKey) => {
            if (catKey === 'Aksesuar') return;
            const source = globalCatalog[catKey];
            if (!source) return;

            const brands = [];
            const models = {};
            Object.keys(source).forEach((brand) => {
                if (isOtherValue(brand)) {
                    models.other = [];
                    return;
                }
                brands.push(brand);
                models[brand] = Array.isArray(source[brand])
                    ? source[brand].filter((model) => !isOtherValue(model))
                    : [];
            });

            CATEGORY_CATALOG[catKey].brands = brands.concat('other');
            CATEGORY_CATALOG[catKey].models = models;
        });
    })();

    function normalizeCategoryKey(raw) {
        if (!raw) return '';
        const s = String(raw).toLowerCase().trim();
        if (['phone', 'telefon', 'telefonlar'].includes(s)) return 'Telefon';
        if (['tablet', 'planşet', 'planset', 'planşetlər', 'plansetler'].includes(s)) return 'Planşet';
        if (['headphone', 'headphones', 'qulaqlıq', 'qulaqliq', 'qulaqcıqlar', 'qulaqciqlar'].includes(s)) return 'Qulaqlıq';
        if (['accessory', 'accessories', 'aksesuar', 'aksessuar', 'aksesuarlar'].includes(s)) return 'Aksesuar';
        if (['case', 'cover', 'korpus', 'kabro', 'qoruyucu', 'qoruyucu / kabro'].includes(s)) return 'Korpus';
        return '';
    }

    function getActiveCategory() {
        const pillCat = document.querySelector('.filter-btn-group[data-group="category"] .filter-pill.active')?.getAttribute('data-value');
        if (pillCat !== undefined && pillCat !== null && pillCat !== '') return pillCat;
        return new URLSearchParams(window.location.search).get('category') || '';
    }

    function getAllBrands() {
        const brandSet = new Set();
        Object.values(CATEGORY_CATALOG).forEach(cat => {
            cat.brands.forEach(b => {
                if (b !== 'other') brandSet.add(b);
            });
        });
        return [...brandSet, 'other'];
    }

    // "Digər modellər" filtri üçün: kataloqda olan standart modellərin siyahısı
    // (marka verilməyibsə bütün kateqoriyaların modelləri birləşdirilir)
    function getStandardModelsForBrand(brand, categoryKey) {
        const norm = normalizeCategoryKey(categoryKey || '');
        if (brand) {
            if (norm && CATEGORY_CATALOG[norm] && Array.isArray(CATEGORY_CATALOG[norm].models[brand])) {
                return CATEGORY_CATALOG[norm].models[brand];
            }
            const merged = [];
            Object.values(CATEGORY_CATALOG).forEach(cat => {
                if (Array.isArray(cat.models[brand])) merged.push(...cat.models[brand]);
            });
            return [...new Set(merged)];
        }
        const all = [];
        Object.values(CATEGORY_CATALOG).forEach(cat => {
            Object.values(cat.models).forEach(list => all.push(...list));
        });
        return [...new Set(all)];
    }

    function updateVisibleFilterSections(activeCategory) {
        const norm = normalizeCategoryKey(activeCategory || getActiveCategory());
        const hiddenGroups = (norm && CATEGORY_CATALOG[norm]) ? CATEGORY_CATALOG[norm].hiddenSections : [];

        ['memory', 'ram', 'screen', 'battery', 'fingerprint', 'nfc', 'waterproof', 'expandable'].forEach(groupName => {
            const btnGroup = document.querySelector(`.filter-btn-group[data-group="${groupName}"]`);
            const sectionWrapper = btnGroup ? btnGroup.closest('.filter-group') : null;
            if (!sectionWrapper) return;

            if (hiddenGroups.includes(groupName)) {
                sectionWrapper.style.display = 'none';
                // Gizli bölmənin bütün aktiv chip-lərini təmizlə (heç biri aktiv görünməsin;
                // "any"/"both" chip-ini avtomatik aktivləşdirmək badge-də saxta say yaradırdı)
                btnGroup.querySelectorAll('.filter-pill.active').forEach(p => p.classList.remove('active'));
            } else {
                sectionWrapper.style.display = 'block';
            }
        });
    }

    function updateBrandOptions(activeCategory, preferredBrand = '') {
        if (!brandSelect) return;
        const norm = normalizeCategoryKey(activeCategory || getActiveCategory());
        const brands = (norm && CATEGORY_CATALOG[norm]) ? CATEGORY_CATALOG[norm].brands : getAllBrands();
        const currentVal = preferredBrand || brandSelect.value;
        const t = getFilterI18n();

        brandSelect.innerHTML = '';
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.className = 'all-brand';
        defaultOpt.setAttribute('data-translate', 'all-brand');
        defaultOpt.textContent = t.allBrands;
        brandSelect.appendChild(defaultOpt);

        let selectedStillExists = false;
        // Markalar A-Z sıralanır, "Digər markalar" həmişə sonda qalır
        const sortedBrands = brands
            .filter(b => b !== 'other')
            .sort((a, b) => a.localeCompare(b, 'az', { sensitivity: 'base' }))
            .concat(brands.filter(b => b === 'other'));
        sortedBrands.forEach(b => {
            const opt = document.createElement('option');
            if (b === 'other') {
                opt.value = 'other';
                opt.setAttribute('data-translate', 'other');
                opt.textContent = t.otherBrand;
            } else {
                opt.value = b;
                opt.textContent = brandDisplayLabel(b, t);
            }
            if (currentVal && (currentVal.toLowerCase() === b.toLowerCase())) {
                opt.selected = true;
                selectedStillExists = true;
            }
            brandSelect.appendChild(opt);
        });

        if (!selectedStillExists && currentVal && currentVal !== 'other') {
            brandSelect.value = '';
        }

        const currentModel = modelSelect ? modelSelect.value : '';
        updateModelOptions(brandSelect.value, currentModel, norm);
    }

    function updateModelOptions(selectedBrand, currentSelectedModel = '', activeCategory = '') {
        if (!modelSelect) return;
        const t = getFilterI18n();
        modelSelect.innerHTML = '';
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = selectedBrand ? t.allModels : t.selectBrand;
        defaultOpt.setAttribute('data-translate', selectedBrand ? 'all-models' : 'select-brand');
        modelSelect.appendChild(defaultOpt);

        if (!selectedBrand) return;

        const norm = normalizeCategoryKey(activeCategory || getActiveCategory());
        let models = [];

        if (norm && CATEGORY_CATALOG[norm] && CATEGORY_CATALOG[norm].models[selectedBrand]) {
            models = CATEGORY_CATALOG[norm].models[selectedBrand];
        } else {
            Object.keys(CATEGORY_CATALOG).forEach(catKey => {
                const catModels = CATEGORY_CATALOG[catKey].models[selectedBrand];
                if (Array.isArray(catModels)) {
                    models = models.concat(catModels);
                }
            });
            models = [...new Set(models)];
        }

        if (models.length > 0) {
            models.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m;
                opt.textContent = m;
                if (currentSelectedModel && m.toLowerCase() === currentSelectedModel.toLowerCase()) {
                    opt.selected = true;
                }
                modelSelect.appendChild(opt);
            });
        }

        const otherOpt = document.createElement('option');
        otherOpt.value = 'other';
        otherOpt.textContent = t.otherModel;
        otherOpt.setAttribute('data-translate', 'other-model');
        if (currentSelectedModel === 'other' || currentSelectedModel.toLowerCase() === 'digər model' || currentSelectedModel.toLowerCase() === 'other model' || currentSelectedModel.toLowerCase() === 'другая модель') {
            otherOpt.selected = true;
        }
        modelSelect.appendChild(otherOpt);
    }

    if (priceMin) priceMin.addEventListener('input', debouncedApply);
    if (priceMax) priceMax.addEventListener('input', debouncedApply);
    if (brandSelect) {
        brandSelect.addEventListener('change', () => {
            const curCat = getActiveCategory();
            updateModelOptions(brandSelect.value, '', curCat);
            debouncedApply();
        });
    }
    if (modelSelect) modelSelect.addEventListener('change', debouncedApply);

    // Listen for language changes and refresh models + filter badge/chips immediately
    document.addEventListener('mobilaz:languagechange', () => {
        const curCat = getActiveCategory();
        const curBrand = brandSelect ? brandSelect.value : '';
        const curModel = modelSelect ? modelSelect.value : '';
        updateBrandOptions(curCat, curBrand);
        updateModelOptions(curBrand, curModel, curCat);
        updateVisibleFilterSections(curCat);
        updateActiveBadge();
    });

    window.addEventListener('storage', (e) => {
        if (e.key === 'lang') {
            const curCat = getActiveCategory();
            const curBrand = brandSelect ? brandSelect.value : '';
            const curModel = modelSelect ? modelSelect.value : '';
            updateBrandOptions(curCat, curBrand);
            updateModelOptions(curBrand, curModel, curCat);
            updateVisibleFilterSections(curCat);
            updateActiveBadge();
        }
    });

    // Make helpers accessible globally
    window.updateModelOptions = updateModelOptions;
    window.updateBrandOptions = updateBrandOptions;
    window.updateVisibleFilterSections = updateVisibleFilterSections;

    // URL parametrlərindən filter UI-ni bərpa edir (paylaşıla bilən ?brand=apple&model=s23 linkləri üçün)
    function restoreFiltersFromURL() {
        const params = new URLSearchParams(window.location.search);
        if (!Array.from(params.keys()).length) return;

        // Axtarış sözü
        const q = params.get('q') || params.get('search');
        if (q && searchInput) searchInput.value = q;

        // Kateqoriya pill-i
        const catParam = params.get('category');
        if (catParam) {
            const catPill = document.querySelector(`.filter-btn-group[data-group="category"] .filter-pill[data-value="${CSS.escape(catParam)}"]`);
            if (catPill) {
                document.querySelectorAll('.filter-btn-group[data-group="category"] .filter-pill').forEach(p => p.classList.remove('active'));
                catPill.classList.add('active');
                if (typeof updateVisibleFilterSections === 'function') updateVisibleFilterSections(catParam);
            }
        }

        // Marka + Model
        const brandParam = params.get('brand');
        const modelParam = params.get('model');
        const curCat = getActiveCategory();
        if (brandParam && brandSelect) {
            updateBrandOptions(curCat, brandParam);
            const opt = Array.from(brandSelect.options || []).find(o => o.value.toLowerCase() === brandParam.toLowerCase());
            if (opt) brandSelect.value = opt.value;
        }
        if (modelParam && modelSelect) {
            updateModelOptions(brandSelect ? brandSelect.value : '', modelParam, curCat);
            const mOpt = Array.from(modelSelect.options || []).find(o => o.value.toLowerCase() === modelParam.toLowerCase());
            if (mOpt) modelSelect.value = mOpt.value;
        }

        // Şəhər
        const cityParam = params.get('city');
        const citySelect = document.querySelector('select[data-filter="city"]');
        if (cityParam && citySelect) {
            const cOpt = Array.from(citySelect.options || []).find(o => o.value === cityParam);
            if (cOpt) citySelect.value = cOpt.value;
        }

        // Qiymət aralığı
        const minP = params.get('minPrice');
        const maxP = params.get('maxPrice');
        if (minP && priceMin) priceMin.value = minP;
        if (maxP && priceMax) priceMax.value = maxP;

        // Pill qrupları (yaddaş, RAM, ekran, batareya, seçim düymələri)
        const pillGroups = ['memory', 'ram', 'screen', 'battery', 'fingerprint', 'nfc', 'waterproof', 'expandable', 'condition', 'delivery', 'seller'];
        pillGroups.forEach(group => {
            const val = params.get(group) || (group === 'memory' ? params.get('storage') : null);
            if (!val || val === 'any' || val === 'both') return;
            const pill = document.querySelector(`.filter-btn-group[data-group="${group}"] .filter-pill[data-value="${CSS.escape(val)}"]`);
            if (pill) {
                pill.closest('.filter-btn-group').querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
            }
        });

        // Rənglər (multi-select, vergüllə ayrılmış)
        const colorParam = params.get('color');
        if (colorParam) {
            colorParam.split(',').forEach(c => {
                const pill = document.querySelector(`.filter-btn-group[data-group="color"] .filter-pill[data-value="${CSS.escape(c.trim())}"]`);
                if (pill) pill.classList.add('active');
            });
        }

        // Sıralama
        const sortParam = (params.get('sort') || params.get('sortBy') || '').toLowerCase();
        const sortSelect = document.getElementById('sortingOptions');
        if (sortSelect && sortParam) {
            if (['price-high', 'price_desc', 'price_high'].includes(sortParam)) sortSelect.value = 'price-high';
            else if (['price-low', 'price_asc', 'price_low'].includes(sortParam)) sortSelect.value = 'price-low';
            else if (['date', 'date_desc', 'newest', 'oldest'].includes(sortParam)) sortSelect.value = 'date';
        }

        updateActiveBadge();
    }
    window.restoreFiltersFromURL = restoreFiltersFromURL;

    // Initialize based on current category
    const curCatInit = getActiveCategory();
    updateVisibleFilterSections(curCatInit);
    updateBrandOptions(curCatInit, brandSelect ? brandSelect.value : '');
    const curBrandInit = brandSelect ? brandSelect.value : '';
    const curModelInit = modelSelect ? modelSelect.value : '';
    updateModelOptions(curBrandInit, curModelInit, curCatInit);
    restoreFiltersFromURL();

    // Catalog helpers
    window.loadCatalog = async function() {
        const dd = document.getElementById('catalogDropdown');
        if (!dd) return;
        try {
            const API_BASE = window.API_URL || (['localhost', '127.0.0.1', ''].includes(window.location.hostname) ? 'http://localhost:5000/api' : '/api');
            const res = await fetch(`${API_BASE}/categories`);
            const json = await res.json();
            const cats = json.data || json;
            if (Array.isArray(cats) && cats.length > 0) {
                const curLang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
                const isRu = curLang === 'RUS' || curLang === 'RU';
                const isEng = curLang === 'ENG' || curLang === 'EN';
                const catMeta = {
                    'accessory': { icon: 'fa-plug', key: 'phone-accessories', label: isRu ? 'Аксессуары для телефонов' : (isEng ? 'Phone Accessories' : 'Telefon aksessuarları'), slug: 'accessory' },
                    'aksesuar': { icon: 'fa-plug', key: 'phone-accessories', label: isRu ? 'Аксессуары для телефонов' : (isEng ? 'Phone Accessories' : 'Telefon aksessuarları'), slug: 'accessory' },
                    'headphone': { icon: 'fa-headphones', key: 'headphone', label: isRu ? 'Наушники' : (isEng ? 'Headphones' : 'Qulaqcıqlar'), slug: 'headphone' },
                    'qulaqlıq': { icon: 'fa-headphones', key: 'headphone', label: isRu ? 'Наушники' : (isEng ? 'Headphones' : 'Qulaqcıqlar'), slug: 'headphone' },
                    'qulaqcıq': { icon: 'fa-headphones', key: 'headphone', label: isRu ? 'Наушники' : (isEng ? 'Headphones' : 'Qulaqcıqlar'), slug: 'headphone' },
                    'tablet': { icon: 'fa-tablet-alt', key: 'tablet', label: isRu ? 'Планшеты' : (isEng ? 'Tablets' : 'Planşetlər'), slug: 'tablet' },
                    'planşet': { icon: 'fa-tablet-alt', key: 'tablet', label: isRu ? 'Планшеты' : (isEng ? 'Tablets' : 'Planşetlər'), slug: 'tablet' },
                    'phone': { icon: 'fa-mobile-alt', key: 'phone', label: isRu ? 'Телефоны' : (isEng ? 'Phones' : 'Telefonlar'), slug: 'phone' },
                    'telefon': { icon: 'fa-mobile-alt', key: 'phone', label: isRu ? 'Телефоны' : (isEng ? 'Phones' : 'Telefonlar'), slug: 'phone' }
                };

                dd.innerHTML = cats.map(cat => {
                    const rawId = String(cat._id || cat.slug || '').toLowerCase();
                    const normName = String(cat.name || '').toLowerCase();
                    const matchedKey = catMeta[rawId] ? rawId : Object.keys(catMeta).find(k => rawId.includes(k) || normName.includes(k));
                    const meta = matchedKey ? catMeta[matchedKey] : { icon: 'fa-tag', key: rawId || normName, label: cat.name, slug: cat.slug || cat.name };
                    const catSlug = meta.slug || cat.slug || meta.key;
                    return `<a href="phone.html?category=${encodeURIComponent(catSlug)}"><i class="fas ${meta.icon}"></i> <span data-translate="${meta.key}">${meta.label}</span></a>`;
                }).join('');

                if (typeof window.applyLanguage === 'function') {
                    window.applyLanguage();
                } else if (typeof window.changeLanguage === 'function') {
                    window.changeLanguage(localStorage.getItem('lang') || 'AZ');
                }
            }
        } catch(e) {
            console.warn('loadCatalog fallback error:', e);
        }
    };

    window.filterByCat = function(catId) {
        const map = {
            'phone': 'Telefon',
            'tablet': 'Planşet',
            'headphone': 'Qulaqlıq',
            'accessory': 'Aksesuar'
        };
        const catName = map[catId] || catId;
        window.location.href = `phone.html?category=${encodeURIComponent(catName)}`;
    };

    window.restoreAndApplyFilters = function(shouldFilterClient = false) {
        // İstifadəçi klikləyib hələ debounce/apply mərhələsinə çatmayıbsa,
        // köhnə URL-dən bərpa etmə — yoxsa təzə seçim itir.
        if (userChangePending) return;
        const params = new URLSearchParams(window.location.search);
        
        ['category', 'memory', 'ram', 'screen', 'battery', 'fingerprint', 'nfc', 'waterproof', 'expandable', 'condition', 'delivery', 'seller'].forEach(group => {
            if (params.has(group)) {
                const val = params.get(group);
                const pills = document.querySelectorAll(`.filter-btn-group[data-group="${group}"] .filter-pill`);
                pills.forEach(p => {
                    if (p.getAttribute('data-value') === val) p.classList.add('active');
                    else p.classList.remove('active');
                });
            }
        });

        const activeCat = params.get('category') || getActiveCategory();
        if (typeof updateVisibleFilterSections === 'function') updateVisibleFilterSections(activeCat);
        if (typeof updateBrandOptions === 'function') updateBrandOptions(activeCat, params.get('brand') || '');

        if (params.has('q') && searchInput) searchInput.value = params.get('q');
        if (params.has('search') && searchInput && !params.has('q')) searchInput.value = params.get('search');
        if (params.has('brand') && document.getElementById('brandSelect')) {
            const bVal = params.get('brand');
            document.getElementById('brandSelect').value = bVal;
            if (typeof updateModelOptions === 'function') updateModelOptions(bVal, params.get('model') || '', activeCat);
        } else if (params.has('model') && document.getElementById('modelSelect')) {
            document.getElementById('modelSelect').value = params.get('model');
        }
        if (params.has('minPrice') && document.getElementById('priceMin')) document.getElementById('priceMin').value = params.get('minPrice');
        if (params.has('maxPrice') && document.getElementById('priceMax') && params.get('maxPrice') !== 'Infinity') document.getElementById('priceMax').value = params.get('maxPrice');
        if (params.has('city') && document.querySelector('select[data-filter="city"]')) document.querySelector('select[data-filter="city"]').value = params.get('city');

        if (params.has('colors') || params.has('color')) {
            const rawColors = params.get('colors') || params.get('color') || '';
            const colors = rawColors.split(',');
            const pills = document.querySelectorAll('.filter-btn-group[data-group="color"] .filter-pill');
            pills.forEach(p => {
                if (colors.includes(p.getAttribute('data-value'))) p.classList.add('active');
                else p.classList.remove('active');
            });
        }
        
        if (shouldFilterClient) {
            applyClientFilters(getActiveFilters());
        }
    };
});
