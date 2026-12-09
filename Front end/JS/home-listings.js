"use strict";

document.addEventListener("DOMContentLoaded", function () {
    const API_BASE = window.API_URL || window.API_BASE || (['localhost', '127.0.0.1', ''].includes(window.location.hostname) ? 'http://localhost:5000/api' : (window.location.origin ? window.location.origin + '/api' : 'https://mobilim-az.onrender.com/api'));
    const API_ORIGIN = API_BASE.replace(/\/api\/?$/, "");
    const DEFAULT_AD_IMAGE = "/assets/images/default-ad.svg";

    const vipContainer = document.getElementById("vipAdsContainer") || document.querySelector(".featured-listings-container") || document.querySelector(".vip-ads-container") || document.getElementById("adsContainer");
    const allAdsContainer = document.getElementById("catalog") || document.querySelector(".all-listings-container") || document.querySelector(".all-ads-container");

    if (!vipContainer && !allAdsContainer) {
        return;
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getImageUrl(image) {
        if (!image) return DEFAULT_AD_IMAGE;

        const value = String(image).trim().replace(/\\/g, "/");
        if (!value) return DEFAULT_AD_IMAGE;
        if (/^(https?:)?\/\//i.test(value) || /^(data:image\/|blob:)/i.test(value)) return value;

        const frontendPath = value.match(/(?:^|\/)Front[- ]end\/(.*)$/i);
        const normalized = (frontendPath ? frontendPath[1] : value).replace(/^\/+/, "");
        if (!normalized) return DEFAULT_AD_IMAGE;

        if (/^(assets|Photo)\//i.test(normalized)) return normalized;
        if (/^(uploads|images)\//i.test(normalized)) return `${API_ORIGIN}/${normalized}`;

        return `${API_ORIGIN}/${normalized}`;
    }

    function attachImageFallbacks(container) {
        container.querySelectorAll(".listing-image img, .elan-image img, .product-image img, .ad-image img").forEach((img) => {
            if (img.dataset.fallbackAttached) return;
            img.dataset.fallbackAttached = "true";
            img.addEventListener("error", function handleImageError() {
                img.removeEventListener("error", handleImageError);
                if (img.getAttribute("src") !== DEFAULT_AD_IMAGE) {
                    img.src = DEFAULT_AD_IMAGE;
                }
            }, { once: true });
        });
    }

    function formatPrice(price) {
        return `${Number(price || 0).toLocaleString("az-AZ")} AZN`;
    }

    function formatDateLabel(value) {
        if (!value) {
            return "";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "";
        }

        return date.toLocaleString("az-AZ", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function mapCardCategory(category) {
        const val = String(category || '').trim().toLowerCase();
        if (val === 'phone' || val === 'telefon') return 'Telefon';
        if (val === 'tablet' || val === 'planşet' || val === 'planset') return 'Planşet';
        if (val === 'headphone' || val === 'qulaqlıq' || val === 'qulaqliq') return 'Qulaqlıq';
        if (val === 'accessory' || val === 'aksesuar' || val === 'aksessuar' || val === 'saat' || val === 'watch') return 'Aksesuar';
        if (val === 'korpus' || val === 'kabro' || val === 'qoruyucu' || val === 'case' || val === 'cover' || val === 'чехол') return 'Korpus';
        return category || 'Telefon';
    }

    function mapCondition(condition) {
        if (condition === "new") return "Yeni";
        if (condition === "used") return "İşlənmiş";
        return condition || "Yeni";
    }

    function getCurrentLang() {
        let l = (localStorage.getItem('lang') || 'AZ').toUpperCase();
        if (l === 'EN') l = 'ENG';
        if (l === 'RU') l = 'RUS';
        if (l !== 'ENG' && l !== 'RUS') l = 'AZ';
        return l;
    }

    const CITY_MAP = {
        'baki': { AZ: 'Bakı', ENG: 'Baku', RUS: 'Баку' },
        'baku': { AZ: 'Bakı', ENG: 'Baku', RUS: 'Баку' },
        'баку': { AZ: 'Bakı', ENG: 'Baku', RUS: 'Баку' },
        'sumqayit': { AZ: 'Sumqayıt', ENG: 'Sumqayit', RUS: 'Сумгаит' },
        'sumqayıt': { AZ: 'Sumqayıt', ENG: 'Sumqayit', RUS: 'Сумгаит' },
        'сумгаит': { AZ: 'Sumqayıt', ENG: 'Sumqayit', RUS: 'Сумгаит' },
        'ganja': { AZ: 'Gəncə', ENG: 'Ganja', RUS: 'Гянджа' },
        'gəncə': { AZ: 'Gəncə', ENG: 'Ganja', RUS: 'Гянджа' },
        'absheron': { AZ: 'Abşeron', ENG: 'Absheron', RUS: 'Апшерон' },
        'abşeron': { AZ: 'Abşeron', ENG: 'Absheron', RUS: 'Апшерон' }
    };

    function formatCity(cityName) {
        if (!cityName) return '';
        const raw = String(cityName).trim();
        const lower = raw.toLowerCase();
        const lang = getCurrentLang();
        if (CITY_MAP[lower]) {
            return CITY_MAP[lower][lang] || CITY_MAP[lower].AZ;
        }
        return raw;
    }

    function getBadgeHtml(ad) {
        const lang = getCurrentLang();
        const now = new Date();
        const isPromoActive = ad.promotionExpiresAt && new Date(ad.promotionExpiresAt) > now;

        if (isPromoActive) {
            if (ad.promotionType === "VIP") {
                return `<span class="elan-badge product-badge vip"><i class="fas fa-crown"></i> VIP</span>`;
            } else if (ad.promotionType === "PRO") {
                return `<span class="elan-badge product-badge pro"><i class="fas fa-bolt"></i> PRO</span>`;
            } else if (ad.promotionType === "Premium") {
                return `<span class="elan-badge product-badge premium"><i class="fas fa-bolt"></i> Premium</span>`;
            } else if (ad.promotionType === "Urgent" || ad.promotionType === "BumpUp") {
                const urgentWord = lang === 'ENG' ? 'Urgent' : (lang === 'RUS' ? 'Срочно' : 'Təcili');
                return `<span class="elan-badge product-badge urgent"><i class="fas fa-fire"></i> ${urgentWord}</span>`;
            }
        }

        const sellerType = ad.sellerType === "store"
            ? (lang === 'ENG' ? 'Store' : (lang === 'RUS' ? 'Магазин' : 'Mağaza'))
            : (lang === 'ENG' ? 'Personal' : (lang === 'RUS' ? 'Частное' : 'Şəxsi'));
        const badgeStyle = ad.sellerType === "store"
            ? ""
            : ' style="background:var(--accent-hover);"';

        return `<span class="elan-badge product-badge"${badgeStyle}>${sellerType}</span>`;
    }

    function createCardMarkup(ad) {
        const hasRealImage = Boolean(ad.images && ad.images.length && ad.images[0]);
        const imageUrl = getImageUrl(ad.images?.[0]);
        const city = escapeHtml(formatCity(ad.city || ""));
        const rawBrand = String(ad.brand || "").trim();
        const rawModel = String(ad.modelName || "").trim();
        const fullTitle = (ad.title && String(ad.title).trim())
            ? String(ad.title).trim()
            : (rawBrand && rawModel && rawModel.toLowerCase().startsWith(rawBrand.toLowerCase())
                ? rawModel
                : [rawBrand, rawModel].filter(Boolean).join(" ") || "Elan");
        const title = escapeHtml(fullTitle);
        const altText = hasRealImage ? title : "Elan şəkli yoxdur";
        const detailUrl = `elan-detail.html?id=${encodeURIComponent(ad._id)}`;
        const nowTime = new Date();
        const isPromoActive = ad.promotionExpiresAt && new Date(ad.promotionExpiresAt) > nowTime;
        const isVip = ad.promotionType === "VIP" && isPromoActive;
        const isPro = (ad.promotionType === "PRO" || ad.promotionType === "Premium") && isPromoActive;
        const promoClass = isVip ? " is-vip" : (isPro ? " is-pro" : "");

        return `
            <a href="${detailUrl}" class="listing-link" style="text-decoration:none;color:inherit">
                <div class="listing-card elan-card product-card item-card${promoClass}"
                    data-id="${escapeHtml(ad._id)}"
                    data-date="${escapeHtml(ad.createdAt || "")}"
                    data-brand="${escapeHtml(ad.brand || "")}"
                    data-model="${escapeHtml(ad.modelName || "")}"
                    data-category="${mapCardCategory(ad.category)}"
                    data-price="${escapeHtml(ad.price || 0)}"
                    data-city="${city}"
                    data-memory="${escapeHtml(ad.specs?.memory || "")}"
                    data-condition="${mapCondition(ad.condition)}"
                    data-seller="${ad.sellerType === "store" ? "store" : "private"}"
                    data-color="${escapeHtml(ad.specs?.color || "")}"
                    data-ram="${escapeHtml(ad.specs?.ram || "")}"
                    data-screen="${escapeHtml(ad.specs?.screenSize || "")}"
                    data-battery="${escapeHtml(ad.specs?.battery || "")}"
                    data-nfc="${ad.specs?.features?.nfc ? "yes" : "no"}"
                    data-fingerprint="${ad.specs?.features?.fingerprint ? "yes" : "no"}"
                    data-waterproof="${ad.specs?.features?.waterproof ? "yes" : "no"}"
                    data-expandable="${ad.specs?.features?.expandable ? "yes" : "no"}"
                    data-delivery="${ad.specs?.features?.delivery ? "yes" : "no"}">
                    <div class="listing-image elan-image product-image">
                        <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" onerror="this.onerror=null;this.src='${DEFAULT_AD_IMAGE}';">
                        ${getBadgeHtml(ad)}
                        <button class="favorite-btn" aria-label="Sevimlilərə əlavə et"><i class="far fa-heart"></i></button>
                    </div>
                    <div class="listing-info elan-info product-info">
                        <div class="listing-price elan-price product-price">${formatPrice(ad.price)}</div>
                        <div class="listing-title elan-title product-title">${title}</div>
                        <div class="listing-location elan-location product-location">
                            <span class="elan-city-box">
                                <i class="fas fa-map-marker-alt"></i>
                                <span class="elan-city-label">${city}</span>
                            </span>
                            <span class="listing-date elan-date product-date">${escapeHtml(formatDateLabel(ad.createdAt))}</span>
                        </div>
                    </div>
                </div>
            </a>
        `;
    }

    function renderEmpty(container, message, translateKey) {
        if (!container) return;
        container.style.display = 'grid';
        const lang = (localStorage.getItem('lang') || 'AZ').toUpperCase();

        if (translateKey === 'vip-empty') {
            const vipTitles = {
                AZ: 'Hazırda VIP elan yoxdur.',
                RUS: 'В настоящее время нет VIP-объявлений',
                RU: 'В настоящее время нет VIP-объявлений',
                ENG: 'No VIP ads currently.'
            };
            const vipDescs = {
                AZ: 'Elanınızı VIP edərək ən öndə nümayiş etdirin və alıcıların diqqətini dərhal cəlb edin!',
                RUS: 'Сделайте объявление VIP, чтобы показать его первым и мгновенно привлечь покупателей!',
                RU: 'Сделайте объявление VIP, чтобы показать его первым и мгновенно привлечь покупателей!',
                ENG: 'Promote your ad to VIP to display it at the top and instantly attract buyers!'
            };
            const vipBtnLabels = {
                AZ: 'Elanını VIP et',
                RUS: 'Сделать VIP',
                RU: 'Сделать VIP',
                ENG: 'Make ad VIP'
            };
            const title = vipTitles[lang] || (lang.includes('RU') ? vipTitles.RUS : (lang.includes('EN') ? vipTitles.ENG : vipTitles.AZ));
            const desc = vipDescs[lang] || (lang.includes('RU') ? vipDescs.RUS : (lang.includes('EN') ? vipDescs.ENG : vipDescs.AZ));
            const btnLabel = vipBtnLabels[lang] || (lang.includes('RU') ? vipBtnLabels.RUS : (lang.includes('EN') ? vipBtnLabels.ENG : vipBtnLabels.AZ));

            container.innerHTML = `
                <div class="empty-vip-banner">
                    <div class="empty-vip-icon-wrap"><i class="fas fa-crown"></i></div>
                    <h4 class="empty-vip-title" data-translate="vip-empty">${escapeHtml(title)}</h4>
                    <p class="empty-vip-desc" data-translate="vip-empty-desc">${escapeHtml(desc)}</p>
                    <a href="elan-yerlesdir.html?vip=1" class="btn-vip-promote">
                        <i class="fas fa-bolt"></i>
                        <span data-translate="make-ad-vip">${escapeHtml(btnLabel)}</span>
                    </a>
                </div>
            `;
            return;
        }

        let text = message;
        if (translateKey) {
            const emptyI18n = {
                'ads-empty': { AZ: 'Hazırda aktiv elan yoxdur.', RUS: 'Объявлений пока нет', RU: 'Объявлений пока нет', ENG: 'No active ads currently.' },
                'no-results': { AZ: 'Nəticə tapılmadı.', RUS: 'Результатов не найдено', RU: 'Результатов не найдено', ENG: 'No results found.' }
            };
            if (emptyI18n[translateKey]) {
                text = emptyI18n[translateKey][lang] || (lang.includes('RU') ? emptyI18n[translateKey]['RUS'] : (lang.includes('EN') ? emptyI18n[translateKey]['ENG'] : emptyI18n[translateKey]['AZ']));
            }
        }
        const keyAttr = translateKey ? ` data-translate="${translateKey}"` : '';
        const iconClass = translateKey === 'no-results' ? 'fa-search' : 'fa-box-open';
        container.innerHTML = `
            <div class="empty-ads-box">
                <i class="fas ${iconClass} empty-ads-icon"></i>
                <span${keyAttr}>${escapeHtml(text)}</span>
            </div>
        `;
    }

    let currentPage = 1;
    const limit = 20;
    let currentQuery = '';
    
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const loadMoreContainer = document.getElementById('loadMoreContainer');

    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', async () => {
            currentPage++;
            await fetchAndAppendAds(false);
        });
    }

    let isLoadingAds = false;
    let activeExtraFilters = {};

    async function fetchAndAppendAds(isInitial = true, filterOverrides = null) {
        if (isLoadingAds) return;
        isLoadingAds = true;
        
        if (filterOverrides && typeof filterOverrides === 'object') {
            activeExtraFilters = Object.assign({}, filterOverrides);
        } else if (isInitial && !filterOverrides) {
            // Keep activeExtraFilters if not explicitly reset
        }
        
        if (isInitial && window.renderSkeletons) {
            window.renderSkeletons(allAdsContainer, 8);
            if (vipContainer) window.renderSkeletons(vipContainer, 4);
        }
        
        try {
            const params = new URLSearchParams(window.location.search);
            const sellerParam = activeExtraFilters.seller || params.get('seller');
            const searchQ = activeExtraFilters.q || currentQuery || params.get('q') || params.get('search');
            
            let apiUrl = new URL(`${API_BASE}/listings`);
            apiUrl.searchParams.set('limit', '20');
            apiUrl.searchParams.set('page', String(currentPage));
            const sortParam = activeExtraFilters.sort || activeExtraFilters.sortBy || params.get('sort') || params.get('sortBy') || document.getElementById('sortingOptions')?.value || 'newest';
            apiUrl.searchParams.set('sortBy', sortParam);
            apiUrl.searchParams.set('sort', sortParam);
            
            if (sellerParam && sellerParam !== 'any' && sellerParam !== 'both') {
                if (['store', 'personal', 'private'].includes(sellerParam)) {
                    apiUrl.searchParams.set('seller', sellerParam);
                } else {
                    apiUrl.searchParams.set('author', sellerParam);
                }
            }
            if (searchQ) {
                apiUrl.searchParams.set('q', searchQ);
            }
            
            // Forward existing URL filters to the backend, overridden by activeExtraFilters
            const filterKeys = [
                'category', 'brand', 'model', 'city', 'condition',
                'minPrice', 'maxPrice', 'storage', 'memory', 'ram',
                'color', 'screen', 'battery', 'nfc', 'waterproof',
                'fingerprint', 'expandable', 'delivery', 'seller',
                'sellerType', 'promotionType'
            ];
            filterKeys.forEach(key => {
                const val = (activeExtraFilters[key] !== undefined && activeExtraFilters[key] !== '')
                    ? activeExtraFilters[key]
                    : params.get(key);
                if (val !== null && val !== undefined && val !== '' && val !== 'any' && val !== 'both' && val !== 'Infinity' && val !== Infinity && val !== '0' && val !== 0) {
                    if (key === 'minPrice' || key === 'maxPrice') {
                        if (isFinite(Number(val))) apiUrl.searchParams.set(key, val);
                    } else {
                        apiUrl.searchParams.set(key, val);
                    }
                }
            });
            
            const response = await fetch(apiUrl.toString());
            const data = await response.json();

            if (!response.ok) throw new Error(data.message || "Elanlar yüklənmədi");

            const ads = Array.isArray(data.ads) ? data.ads : [];
            
            // Only update VIP on initial load
            if (isInitial) {
                if (window.removeSkeletons) window.removeSkeletons(vipContainer);
                const now = new Date();
                const vipAds = ads.filter((ad) => 
                    (ad.promotionType === "VIP" || ad.promotionType === "PRO" || ad.promotionType === "Premium") &&
                    ad.promotionExpiresAt && new Date(ad.promotionExpiresAt) > now
                ).slice(0, 8);
                vipContainer.innerHTML = vipAds.length ? vipAds.map(createCardMarkup).join("") : "";
                attachImageFallbacks(vipContainer);
                if (!vipAds.length) renderEmpty(vipContainer, "Hazırda VIP elan yoxdur.", "vip-empty");

                const showAllVipBtn = document.getElementById('show-all-vip') || document.querySelector('.show-all-btn') || document.querySelector('.all-view');
                if (showAllVipBtn) {
                    if (!vipAds.length) {
                        showAllVipBtn.style.display = 'none';
                    } else {
                        showAllVipBtn.style.display = 'inline-flex';
                        const currentLang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
                        showAllVipBtn.textContent = (currentLang.includes('RU') ? 'Показать все' : (currentLang.includes('EN') ? 'Show all' : 'Hamısını göstər'));
                        showAllVipBtn.onclick = () => {
                            if (typeof window.searchAdsFromAPI === 'function') {
                                window.searchAdsFromAPI({ promotionType: 'VIP' });
                            }
                            document.querySelector('.all-listings-section, .catalog-section, .all-ads-section')?.scrollIntoView({ behavior: 'smooth' });
                        };
                    }
                }
                
                if (window.removeSkeletons) window.removeSkeletons(allAdsContainer);
                allAdsContainer.innerHTML = "";
            }

            const newAdsHtml = ads.map(createCardMarkup).join("");
            
            if (isInitial && ads.length === 0) {
                const lang = (localStorage.getItem('lang') || 'AZ').toUpperCase();
                const isRu = lang === 'RUS' || lang === 'RU';
                const isEng = lang === 'ENG' || lang === 'EN';
                const notFoundMsg = isRu ? `По запросу "${searchQ || ''}" ничего не найдено.` : (isEng ? `No results found for "${searchQ || ''}".` : `"${searchQ || ''}" üçün nəticə tapılmadı.`);
                renderEmpty(allAdsContainer, searchQ ? notFoundMsg : "Hazırda aktiv elan yoxdur.", searchQ ? "no-results" : "ads-empty");
            } else {
                allAdsContainer.insertAdjacentHTML('beforeend', newAdsHtml);
                attachImageFallbacks(allAdsContainer);

                if (typeof window.sortAds === 'function') {
                    window.sortAds(sortParam);
                }

                const sortingSelect = document.getElementById("sortingOptions");
                if (sortingSelect) {
                    if (sortParam === "price_desc" || sortParam === "price-high") sortingSelect.value = "price-high";
                    else if (sortParam === "price_asc" || sortParam === "price-low") sortingSelect.value = "price-low";
                    else if (sortParam === "date" || sortParam === "date_desc" || sortParam === "newest") sortingSelect.value = "date";
                }
            }

            // Show/hide load more button
            if (loadMoreContainer) {
                const hasNext = data.hasNextPage !== undefined ? data.hasNextPage : (data.pagination?.hasNextPage ?? (ads.length >= 20));
                if (!hasNext || ads.length < 20) {
                    loadMoreContainer.style.display = 'none';
                } else {
                    loadMoreContainer.style.display = 'block';
                }
            }

            // Ensure Kataloq button remains visible
            const catBtns = document.querySelectorAll('#catalogBtn, .catalog-btn, .catalog-button, .btn-katalog');
            catBtns.forEach(btn => {
                btn.style.display = 'inline-flex';
                btn.style.visibility = 'visible';
                btn.style.opacity = '1';
            });

            if (window.initializeFavoriteButtons) window.initializeFavoriteButtons();

            if (window.restoreAndApplyFilters) {
                window.restoreAndApplyFilters(false);
            }

            return { count: ads.length, ads };
        } catch (error) {
            if (isInitial) {
                renderEmpty(vipContainer, "VIP elanlar yüklənmədi.");
                renderEmpty(allAdsContainer, "Elanlar yüklənmədi.");
            }
            console.error("Home ads load error:", error);
            throw error;
        } finally {
            isLoadingAds = false;
        }
    }

    async function loadAds() {
        currentPage = 1;
        currentQuery = '';
        activeExtraFilters = {};
        if (loadMoreContainer) loadMoreContainer.style.display = 'none';
        
        await fetchAndAppendAds(true, {});
    }

    window.searchAdsFromAPI = async function (filterArg) {
        currentPage = 1;
        let overrides = {};
        if (typeof filterArg === 'string') {
            currentQuery = filterArg.trim();
            overrides = { q: currentQuery };
        } else if (filterArg && typeof filterArg === 'object') {
            currentQuery = filterArg.q ? filterArg.q.trim() : '';
            overrides = Object.assign({}, filterArg);
        } else {
            currentQuery = '';
            overrides = {};
        }
        activeExtraFilters = overrides;
        if (loadMoreContainer) loadMoreContainer.style.display = 'none';
        
        return await fetchAndAppendAds(true, overrides);
    };


    // Expose reload for reset scenario
    window.reloadAllAds = loadAds;

    // ✅ Immediately wipe hardcoded dummy cards so fake ?id=1 links are never clickable
    vipContainer.innerHTML = ``;
    allAdsContainer.innerHTML = ``;
    loadAds();

    document.addEventListener('mobilaz:languagechange', () => {
        if (typeof window.reloadAllAds === 'function') {
            window.reloadAllAds();
        }
    });
});
