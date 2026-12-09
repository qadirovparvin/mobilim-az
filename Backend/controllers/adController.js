const Ad = require('../models/Ad');
const AdView = require('../models/AdView');
const logger = require('../utils/logger');
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Store = require('../models/Store');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const BoostIdempotency = require('../models/BoostIdempotency');
const { DELETED_AD_STATUS, softDeleteAd } = require('../utils/adLifecycle');
const {
    ALLOWED_FEATURE_FIELDS,
    ALLOWED_SPEC_FIELDS,
    ALLOWED_SPEC_VALUES,
    sanitizePlainText,
    sanitizeSpecs,
    sanitizeUrlArray
} = require('../utils/sanitizers');
const {
    readBoolean,
    readEnum,
    readNumber,
    readObjectId,
    readString,
    safePageLimit,
    validateAllowedFields
} = require('../utils/securityValidation');
const { getCache, setCache, invalidateCache } = require('../utils/redisClient');
const { activeListingFilter, activeVipFilter, hasActiveVip } = require('../utils/listingVisibility');
const { normalizePhone } = require('../utils/phoneUtils');
const { STANDARD_BRANDS, BRAND_MODELS: STANDARD_BRAND_MODELS } = require('../utils/standardCatalog');
const { imageExists } = require('../utils/imageAssetStore');

// Köhnə (Render restartında silinmiş) şəkil URL-lərini at — yalnız həqiqətən mövcud olanlar qalır.
// Bu, istifadəçi redaktədə itmiş şəkilləri əl ilə silməsə də, yeni yükləmənin görünməsini təmin edir.
const dropMissingImages = async (urls = []) => {
    const list = Array.isArray(urls) ? urls : [urls];
    const checked = await Promise.all(list.map(async (url) => ((await imageExists(url)) ? url : null)));
    const alive = checked.filter(Boolean);
    if (alive.length !== list.length) {
        logger.warn(`[ad-images] ${list.length - alive.length} itmiş şəkil URL-i atıldı`);
    }
    return alive;
};

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ─── Promotion pricing (AZN) ────────────────────────────────
const BOOST_PRICES = { Urgent: 3, BumpUp: 3, VIP: 5, Premium: 10, PRO: 10 };
const BOOST_DAYS = { Urgent: 3, BumpUp: 3, VIP: 7, Premium: 15, PRO: 15 };
const ALLOWED_CATEGORIES = ['Telefon', 'Planşet', 'Aksesuar', 'Qulaqlıq', 'Korpus'];

// ─── Marka/model placeholder-ləri ───────────────────────────
// Seçim siyahılarındakı "Bütün markalar" / "Bütün modellər" / "Digər" dəyərləri
// real marka-model kimi qəbul edilmir. İstifadəçi konkret ad seçməli/daxil etməlidir.
const PLACEHOLDER_BRAND_VALUES = [
    'all', 'bütün', 'butun', 'bütün markalar', 'butun markalar',
    'digər', 'diger', 'digər marka', 'diger marka'
];
const PLACEHOLDER_MODEL_VALUES = [
    'all', 'bütün', 'butun', 'bütün modellər', 'butun modeller', 'bütün modeller',
    'butun modellər', 'digər model', 'diger model', 'digər', 'diger'
];
const normalizePlaceholderValue = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
const isGenericOtherValue = (value) => /^dig[əe]r\b/i.test(normalizePlaceholderValue(value));
const isPlaceholderBrand = (value) => isGenericOtherValue(value) || PLACEHOLDER_BRAND_VALUES.includes(normalizePlaceholderValue(value));
const isPlaceholderModel = (value) => isGenericOtherValue(value) || PLACEHOLDER_MODEL_VALUES.includes(normalizePlaceholderValue(value));
const CONCRETE_BRAND_MODEL_MESSAGE = 'Zəhmət olmasa konkret marka və model seçin';

// ── "Bu gün" sayğacı üçün Bakı vaxtı ilə günün başlanğıcı (UTC+4) ──
const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;
const startOfBakuDay = () => {
    const now = Date.now();
    const bakuMidnight = Math.floor((now + BAKU_OFFSET_MS) / 86400000) * 86400000;
    return new Date(bakuMidnight - BAKU_OFFSET_MS);
};

const countViewsToday = async (adId) => {
    try {
        return await AdView.countDocuments({ ad: adId, createdAt: { $gte: startOfBakuDay() } });
    } catch (_) {
        return 0;
    }
};

const httpError = (status, payload) => {
    const error = new Error(payload.message);
    error.status = status;
    error.payload = payload;
    return error;
};


const getApprovedOwnedStore = async (storeId, userId) => {
    if (!storeId) return null;
    return Store.findOne({ _id: storeId, owner: userId, status: 'active', isVerified: true });
};

// @desc    Get ads (public, with filtering & pagination)
// @route   GET /api/ads
// @access  Public
const getAds = async (req, res, next) => {
    try {
        validateAllowedFields(req.query, [
            'q', 'search', 'category', 'brand', 'model', 'city', 'condition',
            'minPrice', 'maxPrice', 'storage', 'memory', 'ram', 'color',
            'screen', 'battery', 'nfc', 'waterproof', 'shockproof', 'fingerprint',
            'expandable', 'delivery', 'seller', 'sellerType', 'promotionType',
            'author', 'sort', 'sortBy', 'page', 'limit'
        ], 'query');
        const {
            q, search, category, brand, model, city, condition,
            minPrice, maxPrice, storage, memory, ram, color,
            screen, battery, nfc, waterproof, shockproof, fingerprint,
            expandable, delivery, seller, sellerType, promotionType,
            author, sort: querySort, sortBy,
            page = 1, limit = 20
        } = req.query;

        const { page: normalizedPage, limit: normalizedLimit, skip } = safePageLimit({ page, limit }, { defaultLimit: 20, maxLimit: 100 });
        const now = new Date();
        const filter = activeListingFilter(now);
        const rawSearch = q || search || '';
        const cleanSearch = readString(rawSearch, { fieldName: 'q', maxLength: 100 });
        const hasTextSearch = Boolean(cleanSearch);

        if (hasTextSearch) {
            const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { title: { $regex: escaped, $options: 'i' } },
                { description: { $regex: escaped, $options: 'i' } },
                { brand: { $regex: escaped, $options: 'i' } },
                { modelName: { $regex: escaped, $options: 'i' } }
            ];
        }

        if (category && category !== 'any' && category !== 'both' && category !== 'all' && category.toLowerCase() !== 'hamısı' && category.toLowerCase() !== 'hamisi') {
            const catVal = readString(category, { fieldName: 'category', maxLength: 80 });
            const catMap = {
                phone: '^(Telefon|Phone)$',
                telefon: '^(Telefon|Phone)$',
                tablet: '^(Planşet|Tablet|Planset)$',
                'planşet': '^(Planşet|Tablet|Planset)$',
                planset: '^(Planşet|Tablet|Planset)$',
                headphone: '^(Qulaqlıq|Headphone|Qulaqliq)$',
                'qulaqlıq': '^(Qulaqlıq|Headphone|Qulaqliq)$',
                accessory: '^(Aksesuar|Accessory|Saat)$',
                aksesuar: '^(Aksesuar|Accessory|Saat)$',
                case: '^(Korpus|Case|Cover|Kabro)$',
                cover: '^(Korpus|Case|Cover|Kabro)$',
                korpus: '^(Korpus|Case|Cover|Kabro)$',
                kabro: '^(Korpus|Case|Cover|Kabro)$',
                qoruyucu: '^(Korpus|Case|Cover|Kabro)$'
            };
            const mappedPattern = catMap[catVal.toLowerCase()];
            if (mappedPattern) {
                filter.category = { $regex: new RegExp(mappedPattern, 'i') };
            } else {
                filter.category = { $regex: new RegExp(`^${catVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
            }
        }
        if (brand && brand !== 'any' && brand !== 'both') {
            const cleanBrand = readString(brand, { fieldName: 'brand', maxLength: 80 });
            if (cleanBrand.toLowerCase() === 'other') {
                // "Digər markalar" — standart kataloqda olmayan brendlər (Meizu, iTel və s.)
                filter.brand = { $nin: STANDARD_BRANDS.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) };
            } else {
                const escapedBrand = cleanBrand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                filter.brand = { $regex: new RegExp(`^${escapedBrand}$`, 'i') };
            }
        }
        if (model && model !== 'any' && model !== 'both') {
            const cleanModel = readString(model, { fieldName: 'model', maxLength: 120 });
            if (cleanModel.toLowerCase() === 'other') {
                // "Digər modellər" — kataloqda olmayan (custom) model adları.
                // Marka seçilibsə yalnız həmin markanın standart modelləri istisna edilir.
                const brandForModels = (brand && brand !== 'any' && brand !== 'both' && String(brand).toLowerCase() !== 'other') ? brand : '';
                const brandKey = brandForModels
                    ? Object.keys(STANDARD_BRAND_MODELS).find((k) => k.toLowerCase() === String(brandForModels).toLowerCase())
                    : '';
                const modelPool = (brandKey && Array.isArray(STANDARD_BRAND_MODELS[brandKey]))
                    ? STANDARD_BRAND_MODELS[brandKey]
                    : Object.values(STANDARD_BRAND_MODELS).flat();
                const uniqueModels = [...new Set(modelPool)];
                filter.modelName = { $nin: uniqueModels.map((m) => new RegExp(`^${escapeRegex(m)}$`, 'i')) };
            } else {
                const escapedModel = cleanModel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                filter.modelName = { $regex: escapedModel, $options: 'i' };
            }
        }
        if (city && city !== 'any' && city !== 'both') {
            const cleanCity = readString(city, { fieldName: 'city', maxLength: 80 });
            // Böyük-kiçik hərf və ə/e yazılış fərqlərinə dözümlü (Abşeron/Abşəron kimi köhnə qeydlər)
            const accentMap = { 'ə': '[əe]', 'e': '[əe]', 'ı': '[ıi]', 'i': '[ıi]' };
            const flexibleCity = escapeRegex(cleanCity).replace(/[əeıi]/g, (ch) => accentMap[ch] || ch);
            filter.city = { $regex: `^${flexibleCity}$`, $options: 'i' };
        }
        if (condition && condition !== 'any' && condition !== 'both') {
            const rawCond = String(condition).trim().toLowerCase();
            let condVal = 'Yeni';
            if (rawCond === 'used' || rawCond === 'islenmis' || rawCond === 'işlənmiş') condVal = 'İşlənmiş';
            else if (rawCond === 'new' || rawCond === 'yeni') condVal = 'Yeni';
            else if (rawCond === 'temir-olunub' || rawCond === 'təmir olunub') condVal = 'Təmir olunub';
            else condVal = condition;
            filter.condition = { $regex: new RegExp(`^${condVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
        }
        if (promotionType) {
            const cleanPromotionType = readEnum(promotionType, ['none', 'BumpUp', 'VIP', 'PRO', 'Urgent', 'Premium'], { fieldName: 'promotionType', required: true, maxLength: 20 });
            if (cleanPromotionType === 'VIP' || cleanPromotionType === 'Premium' || cleanPromotionType === 'PRO') {
                Object.assign(filter, activeVipFilter(now));
            } else {
                filter.promotionType = cleanPromotionType;
            }
        }
        const activeSeller = seller || sellerType;
        if (activeSeller && activeSeller !== 'any' && activeSeller !== 'both') {
            filter.sellerType = (activeSeller === 'store' || activeSeller === 'Mağaza') ? 'store' : 'personal';
        }
        if (author) filter.author = readObjectId(author, 'author');
        if (minPrice && minPrice !== '0' && minPrice !== 'null' && minPrice !== 'undefined') {
            try {
                const parsedMin = readNumber(minPrice, { fieldName: 'minPrice', min: 0, max: 1000000 });
                filter.price = filter.price || {};
                filter.price.$gte = parsedMin;
            } catch (e) { /* ignore invalid minPrice */ }
        }
        if (maxPrice && maxPrice !== 'Infinity' && maxPrice !== 'null' && maxPrice !== 'undefined') {
            try {
                const parsedMax = readNumber(maxPrice, { fieldName: 'maxPrice', min: 0, max: 1000000 });
                filter.price = filter.price || {};
                filter.price.$lte = parsedMax;
            } catch (e) { /* ignore invalid maxPrice */ }
        }
        const storageVal = storage || memory;
        if (storageVal && storageVal !== 'any' && storageVal !== 'both') {
            const cleanStorage = readString(storageVal, { fieldName: 'storage', maxLength: 80 });
            let storageRegex;
            if (cleanStorage === 'below-64') {
                // Köhnə "64 GB-dan az" dəyərləri də daxil edilir (köhnə URL-lər üçün backward-compat)
                storageRegex = { $regex: '(^|\\D)(4|8|16|32)\\s*(gb|g|$)|64-dan-az|below-64', $options: 'i' };
            } else if (cleanStorage === '512+') {
                // 512 GB, 1 TB, 2 TB və köhnə "512 GB-dan çox" dəyərləri (köhnə URL-lər üçün)
                storageRegex = { $regex: '(^|\\D)(512|1024|2048)\\s*(gb|g|$)|[12]\\s*tb|512-den-cox|512\\+', $options: 'i' };
            } else if (cleanStorage === '1024+') {
                // "1 TB+" — 1 TB və 2 TB yaddaşlar
                storageRegex = { $regex: '(^|\\D)(1024|2048)\\s*(gb|g|$)|[12]\\s*tb|512-den-cox|512\\+', $options: 'i' };
            } else {
                const escapedStorage = cleanStorage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                storageRegex = { $regex: `(^|\\D)${escapedStorage}(\\s*gb|\\s*g|\\D|$)`, $options: 'i' };
            }
            filter.$and = filter.$and || [];
            filter.$and.push({
                $or: [
                    { 'specs.memory': storageRegex },
                    { yaddas: storageRegex }
                ]
            });
        }
        if (ram && ram !== 'any' && ram !== 'both') {
            const cleanRam = readString(ram, { fieldName: 'ram', maxLength: 80 });
            let ramRegex;
            if (cleanRam === '16+') {
                // "16 GB+" — 16 və daha yuxarı (24, 32, köhnə "16-dan-cox" daxil)
                ramRegex = { $regex: '(^|\\D)(16|24|32|48|64)\\s*(gb|g|$)|16-dan-cox|16\\+', $options: 'i' };
            } else {
                const escapedRam = cleanRam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                ramRegex = { $regex: `(^|\\D)${escapedRam}(\\s*gb|\\s*g|\\D|$)`, $options: 'i' };
            }
            filter.$and = filter.$and || [];
            filter.$and.push({
                $or: [
                    { 'specs.ram': ramRegex },
                    { ram: ramRegex }
                ]
            });
        }
        if (color && color !== 'any' && color !== 'both') {
            const cleanColor = readString(color, { fieldName: 'color', maxLength: 80 });
            const escapedColor = cleanColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter['specs.color'] = { $regex: escapedColor, $options: 'i' };
        }
        if (screen && screen !== 'any' && screen !== 'both') {
            const cleanScreen = readString(screen, { fieldName: 'screen', maxLength: 80 });
            const escapedScreen = cleanScreen.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter['specs.screenSize'] = { $regex: escapedScreen, $options: 'i' };
        }
        if (battery && battery !== 'any' && battery !== 'both') {
            const cleanBattery = readString(battery, { fieldName: 'battery', maxLength: 80 });
            const escapedBattery = cleanBattery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter['specs.battery'] = { $regex: escapedBattery, $options: 'i' };
        }
        if (expandable === 'yes' || expandable === 'true' || readBoolean(expandable, { fieldName: 'expandable' }) === true) {
            filter['specs.features.expandable'] = true;
        }
        if (delivery === 'yes' || delivery === 'true' || readBoolean(delivery, { fieldName: 'delivery' }) === true) {
            filter['specs.features.delivery'] = true;
        }
        if (nfc === 'yes' || nfc === 'true' || readBoolean(nfc, { fieldName: 'nfc' }) === true) {
            filter['specs.features.nfc'] = true;
        }
        if (waterproof === 'yes' || waterproof === 'true' || readBoolean(waterproof, { fieldName: 'waterproof' }) === true) {
            filter['specs.features.waterproof'] = true;
        }
        if (shockproof === 'yes' || shockproof === 'true' || readBoolean(shockproof, { fieldName: 'shockproof' }) === true) {
            filter['specs.features.shockproof'] = true;
        }
        if (fingerprint === 'yes' || fingerprint === 'true' || readBoolean(fingerprint, { fieldName: 'fingerprint' }) === true) {
            filter['specs.features.fingerprint'] = true;
        }

        const sortParam = (querySort || sortBy || req.query.sort || req.query.sortBy || 'newest').toString().trim().toLowerCase();
        let sort = {};
        if (sortParam === 'price_desc' || sortParam === 'price-high' || sortParam === 'price_high') {
            sort = { price: -1 };
        } else if (sortParam === 'price_asc' || sortParam === 'price-low' || sortParam === 'price_low') {
            sort = { price: 1 };
        } else if (sortParam === 'date_desc' || sortParam === 'date' || sortParam === 'newest') {
            sort = { createdAt: -1 };
        } else if (sortParam === 'date_asc' || sortParam === 'oldest') {
            sort = { createdAt: 1 };
        } else if (sortParam === 'popular') {
            sort = { views: -1 };
        } else {
            sort = { createdAt: -1 }; // default newest
        }

        // Dominance 24h: aktiv dominance olan elanlar Top 3-də sabit yer tutur
        if (!hasTextSearch && sortParam === 'newest') {
            sort = { dominanceUntil: -1, createdAt: -1 };
        }

        const isVIPQuery = promotionType === 'VIP' && normalizedPage === 1 && !hasTextSearch;
        let cacheKey = null;

        if (isVIPQuery) {
            cacheKey = `ads:VIP:cache:${JSON.stringify(req.query)}`;
            const cachedData = await getCache(cacheKey);
            if (cachedData) {
                return res.json(cachedData);
            }
        }

        const total = await Ad.countDocuments(filter);

        const query = Ad.find(filter);

        const ads = await query
            .sort(sort)
            .skip(skip)
            .limit(normalizedLimit)
            .populate('author', 'name lastName email avatar phone')
            .populate('store', 'storeName logoUrl isVerified rating')
            .lean();
        ads.forEach((ad) => {
            if (!hasActiveVip(ad, now) && ad.promotionType === 'VIP') {
                ad.promotionType = 'none';
            }
        });

        // Fair rotation for VIP listings: no permanent first place promise
        if (isVIPQuery && Array.isArray(ads) && ads.length > 1) {
            for (let i = ads.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [ads[i], ads[j]] = [ads[j], ads[i]];
            }
        }

        const totalPages = Math.ceil(total / normalizedLimit);
        const responseData = {
            ads,
            page: normalizedPage,
            limit: normalizedLimit,
            totalAds: total,
            totalPages,
            hasNextPage: normalizedPage < totalPages,
            hasPreviousPage: normalizedPage > 1
        };

        if (cacheKey) {
            await setCache(cacheKey, responseData, Number(process.env.REDIS_TTL_SEC) || 300);
        }

        res.json(responseData);

    } catch (error) {
        logger.error(error);
        next(error);
    }
};

// @desc    Get single ad by ID (increments view count)
// @route   GET /api/ads/:id
// @access  Public
const getAdById = async (req, res, next) => {
    try {
        const idParam = String(req.params.id || '').trim();
        if (!idParam) {
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        console.log('[adController] getAdById req.params:', req.params);

        const isObjectId = mongoose.Types.ObjectId.isValid(idParam);
        const isMobPattern = /^MOB-[A-Z0-9_-]{3,20}$/i.test(idParam);

        // If not valid ObjectId and not MOB pattern, return 404 immediately
        if (!isObjectId && !isMobPattern) {
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        const baseQuery = { status: { $ne: DELETED_AD_STATUS } };
        let ad = null;

        // 1. Try finding by MongoDB ObjectId
        if (isObjectId) {
            const queryObj = Ad.findOne({
                ...baseQuery,
                _id: idParam
            })
                .populate('author', 'name lastName email avatar phone createdAt rating')
                .populate('store', 'storeName logoUrl coverUrl isVerified rating reviewCount contactNumber socialLinks');
            ad = (queryObj && typeof queryObj.lean === 'function') ? await queryObj.lean() : await queryObj;
        }

        // 2. If not found by ObjectId, try finding by adNumber (e.g. MOB-5D3802)
        if (!ad && isMobPattern) {
            const cleanNum = idParam.trim();
            const candidates = [cleanNum, cleanNum.toUpperCase(), cleanNum.toLowerCase()];
            if (!cleanNum.toUpperCase().startsWith('MOB-')) {
                candidates.push(`MOB-${cleanNum.toUpperCase()}`);
            }
            const queryObj = Ad.findOne({
                ...baseQuery,
                adNumber: { $in: candidates }
            })
                .populate('author', 'name lastName email avatar phone createdAt rating')
                .populate('store', 'storeName logoUrl coverUrl isVerified rating reviewCount contactNumber socialLinks');
            ad = (queryObj && typeof queryObj.lean === 'function') ? await queryObj.lean() : await queryObj;
        }

        // 3. If still not found, return 404
        if (!ad) {
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        // 4. Handle deleted user / author: ensure author and user are never null
        if (!ad.author) {
            ad.author = {
                name: 'Silinmiş istifadəçi',
                lastName: '',
                phone: '',
                avatar: null,
                rating: 0
            };
        }
        // Alias user to author for full compatibility with React/MERN or any client expectations
        ad.user = ad.author;

        // Ensure images is always a valid array
        ad.images = Array.isArray(ad.images) ? ad.images.filter(Boolean) : (ad.images ? [ad.images] : []);
        ad.specs = ad.specs || {};

        // Real "bu gün" sayğacı — AdView kolleksiyasından (Bakı vaxtı ilə gün)
        ad.views = Number(ad.views) || 0;
        ad.viewsToday = await countViewsToday(ad._id);

        // 5. Baxış sayğacı GET-də artırılmır — real izləmə üçün
        //    frontend POST /api/ads/:id/view çağırır (24 saatda bir dəfə,
        //    IP/istifadəçi deduplikasiyası ilə → trackAdView)

        if (!hasActiveVip(ad) && ad.promotionType === 'VIP') {
            ad.promotionType = 'none';
        }

        // Always return 200 with ad object, never throw 500
        return res.status(200).json(ad);
    } catch (error) {
        console.error('[adController] getAdById error:', error);
        return res.status(500).json({ message: 'Server xətası baş verdi' });
    }
};

// @desc    Real baxış sayğacı: hər IP/istifadəçi üçün 24 saatda bir dəfə artır
// @route   POST /api/ads/:id/view
// @access  Public (optional auth — sahibin öz elanına baxışı sayılmır)
const trackAdView = async (req, res, next) => {
    try {
        const ad = await Ad.findById(req.params.id).select('author views').lean();
        if (!ad) {
            return res.status(404).json({ success: false, message: 'Elan tapılmadı' });
        }

        const authorId = ad.author ? ad.author.toString() : null;
        const userId = req.user && req.user._id ? req.user._id.toString() : null;

        // Sahəbin öz elanına baxışı sayılmır (self-view qorunması)
        if (userId && authorId && userId === authorId) {
            return res.status(200).json({ success: true, counted: false, views: ad.views || 0, viewsToday: await countViewsToday(ad._id), reason: 'owner' });
        }

        // Baxan açarı müəyyənləşdir: girişli istifadəçi üçün user ID, qonaq üçün IP hash
        const ipRaw = String((req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || 'unknown');
        const viewerKey = userId
            ? `u:${userId}`
            : `ip:${crypto.createHash('sha256').update(ipRaw).digest('hex')}`;

        // Unikal indeks + upsert: sənəd mövcuddursa qaytarır, yoxdursa yaradır.
        // TTL 24 saatdan sonra sənədi silir → eyni baxan növbəti gündə yenidən sayılır.
        const existing = await AdView.findOneAndUpdate(
            { ad: ad._id, viewerKey },
            { $setOnInsert: { ad: ad._id, viewerKey, createdAt: new Date() } },
            { upsert: true, new: false, setDefaultsOnInsert: true }
        ).lean();

        if (existing) {
            // 24 saat içində artıq baxıb — sayğac dəyişmir
            return res.status(200).json({ success: true, counted: false, views: ad.views || 0, viewsToday: await countViewsToday(ad._id), reason: 'duplicate' });
        }

        // Yeni baxış — atomik olaraq +1
        const updated = await Ad.findByIdAndUpdate(ad._id, { $inc: { views: 1 } }, { new: true }).select('views').lean();
        return res.status(200).json({
            success: true,
            counted: true,
            views: updated ? updated.views : (ad.views || 0) + 1,
            viewsToday: await countViewsToday(ad._id)
        });
    } catch (error) {
        // E11000 — paralel sorğu yarımçatmış duplikat: duplicate kimi qəbul edirik
        if (error && error.code === 11000) {
            try {
                const fresh = await Ad.findById(req.params.id).select('views').lean();
                return res.status(200).json({
                    success: true,
                    counted: false,
                    views: (fresh && fresh.views) || 0,
                    viewsToday: await countViewsToday(req.params.id),
                    reason: 'duplicate'
                });
            } catch (_) { /* aşağıda ümumi xəta */ }
        }
        logger.error(`[adController] trackAdView error: ${error.message}`);
        return next(error);
    }
};

// @desc    Create a new ad
// @route   POST /api/ads
// @access  Private
const createAd = async (req, res, next) => {
    try {
        validateAllowedFields(req.body, [
            'category', 'brand', 'modelName', 'price', 'condition',
            'description', 'images', 'city', 'region', 'contactPhone',
            'sellerType', 'store', 'specs', 'yaddas', 'ram'
        ], 'body');
        const {
            category, brand, modelName, price, condition,
            description, images, city, region, contactPhone,
            sellerType, store, specs, yaddas, ram
        } = req.body;

        if (!category || !brand || !modelName || !price || !city) {
            return res.status(400).json({ message: 'Məcburi sahələri doldurun' });
        }
        const normalizedPrice = Number(price);
        if (!Number.isFinite(normalizedPrice) || normalizedPrice <= 0) {
            return res.status(400).json({ message: 'Qiymət düzgün deyil' });
        }
        const cleanCategory = sanitizePlainText(category, { maxLength: 80, allowEmpty: false });
        const cleanBrand = sanitizePlainText(brand, { maxLength: 80, allowEmpty: false });
        const cleanModelName = sanitizePlainText(modelName, { maxLength: 120, allowEmpty: false });
        const cleanCity = sanitizePlainText(city, { maxLength: 80, allowEmpty: false });
        if (!cleanCategory || !cleanBrand || !cleanModelName || !cleanCity) {
            return res.status(400).json({ message: 'Məcburi sahələr düzgün deyil' });
        }
        if (isPlaceholderBrand(cleanBrand) || isPlaceholderModel(cleanModelName)) {
            return res.status(400).json({ message: CONCRETE_BRAND_MODEL_MESSAGE });
        }

        let rawImages = images;
        if (typeof rawImages === 'string') {
            try { rawImages = JSON.parse(rawImages); } catch (e) { rawImages = [rawImages]; }
        }
        if (!Array.isArray(rawImages)) rawImages = rawImages ? [rawImages] : [];
        if (req.files && req.files.length > 0) {
            const uploadedUrls = req.files.map(f => f.cloudinaryUrl || `/uploads/${f.filename}`);
            rawImages = rawImages.concat(uploadedUrls);
        } else if (req.file) {
            rawImages.push(req.file.cloudinaryUrl || `/uploads/${req.file.filename}`);
        }

        const cleanImages = sanitizeUrlArray(rawImages || []);
        if (cleanImages === null) return res.status(400).json({ message: 'Şəkil URL-ləri düzgün deyil' });
        if (!cleanImages || cleanImages.length < 1) return res.status(400).json({ message: 'Ən azı 1 şəkil yüklənməlidir' });

        let listingSellerType = 'personal';
        let listingStore = null;
        if (sellerType === 'store' || store) {
            const approvedStore = await getApprovedOwnedStore(readObjectId(store, 'store'), req.user._id);
            if (!approvedStore) {
                return res.status(403).json({ message: 'Təsdiqlənmiş mağaza olmadan mağaza elanı yerləşdirilə bilməz' });
            }
            listingSellerType = 'store';
            listingStore = approvedStore._id;
        }

        let cleanCondition = null;
        if (condition) {
            const rawCond = String(condition).trim();
            if (rawCond === 'yeni' || rawCond === 'Yeni') cleanCondition = 'Yeni';
            else if (rawCond === 'islenmis' || rawCond === 'İşlənmiş') cleanCondition = 'İşlənmiş';
            else if (rawCond === 'temir-olunub' || rawCond === 'Təmir olunub') cleanCondition = 'Təmir olunub';
            else if (rawCond !== '') cleanCondition = sanitizePlainText(rawCond, { maxLength: 50 });
        }

        let parsedSpecs = specs;
        if (typeof parsedSpecs === 'string') {
            try { parsedSpecs = JSON.parse(parsedSpecs); } catch (e) { }
        }
        const cleanSpecs = sanitizeSpecs(parsedSpecs);
        const cleanYaddas = sanitizePlainText(yaddas || cleanSpecs?.memory || '', { maxLength: 80 }) || null;
        const cleanRam = sanitizePlainText(ram || cleanSpecs?.ram || '', { maxLength: 80 }) || null;
        if (cleanSpecs) {
            if (cleanYaddas && !cleanSpecs.memory) cleanSpecs.memory = cleanYaddas;
            if (cleanRam && !cleanSpecs.ram) cleanSpecs.ram = cleanRam;
        }

        // Check active ad limit based on package
        const User = require('../models/User');
        const userDoc = await User.findById(req.user._id).select('activePackage packageExpiresAt role');
        let maxActiveAds = 2; // Standart default
        if (userDoc) {
            if (userDoc.role === 'admin') {
                maxActiveAds = 99999;
            } else if (userDoc.activePackage && userDoc.packageExpiresAt && new Date(userDoc.packageExpiresAt) > new Date()) {
                const pkg = String(userDoc.activePackage).toUpperCase();
                if (pkg === 'MINI' || pkg === 'SELLER_MINI') maxActiveAds = 15;
                else if (pkg === 'PLUS' || pkg === 'SELLER_PLUS') maxActiveAds = 40;
                else if (pkg === 'MAX' || pkg === 'SELLER_MAX') maxActiveAds = 90;
                else if (pkg === 'PRO') maxActiveAds = 25;
                else if (pkg === 'VIP') maxActiveAds = 10;
            }
        }

        const currentActiveCount = await Ad.countDocuments({
            author: req.user._id,
            status: { $in: ['active', 'pending'] }
        });

        if (currentActiveCount >= maxActiveAds) {
            return res.status(403).json({
                error: `Limit doldu (${maxActiveAds} aktiv elan). Daha çox elan üçün paketinizi yüksəldin.`,
                message: `Mövcud paketiniz üzrə eyni anda maksimum ${maxActiveAds} aktiv elan yerləşdirə bilərsiniz. Daha çox elan üçün paketinizi yüksəldin.`
            });
        }

        let adNumber = req.body.adNumber;
        if (!adNumber) {
            const count = await Ad.countDocuments();
            let candidate = `MOB-${(count + 1).toString().padStart(6, '0')}`;
            const exists = await Ad.exists({ adNumber: candidate });
            if (exists) {
                candidate = `MOB-${Date.now().toString().slice(-6)}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
            }
            adNumber = candidate;
        }

        let normalizedContactPhone = '';
        const phoneToValidate = contactPhone || (req.user && req.user.phone) || '';
        if (phoneToValidate) {
            try {
                normalizedContactPhone = normalizePhone(phoneToValidate);
            } catch (pErr) {
                return res.status(400).json({ message: pErr.message || 'Düzgün əlaqə nömrəsi daxil edin.' });
            }
        }

        const generatedTitle = (cleanModelName && cleanModelName.toLowerCase().startsWith(cleanBrand.toLowerCase()))
            ? cleanModelName
            : [cleanBrand, cleanModelName].filter(Boolean).join(' ');

        const ad = await Ad.create({
            adNumber,
            title: sanitizePlainText(req.body.title || '', { maxLength: 150 }) || generatedTitle,
            author: req.user._id,
            category: cleanCategory,
            brand: cleanBrand,
            modelName: cleanModelName,
            price: normalizedPrice,
            condition: cleanCondition,
            yaddas: cleanYaddas,
            ram: cleanRam,
            description: sanitizePlainText(description || '', { maxLength: 5000 }),
            images: cleanImages || [],
            city: cleanCity,
            region: sanitizePlainText(region || '', { maxLength: 80 }),
            contactPhone: normalizedContactPhone || sanitizePlainText(contactPhone || req.user.phone || '', { maxLength: 40 }),
            sellerType: listingSellerType,
            store: listingStore,
            specs: cleanSpecs,
            status: 'pending'
        });

        await Notification.create({
            user: req.user._id,
            type: 'ad_status',
            title: 'Elanınız göndərildi',
            body: `"${ad.brand} ${ad.modelName}" elanı yoxlama üçün göndərildi.`,
            link: `/cabinet.html#my-ads`,
            relatedId: ad._id,
            relatedType: 'Ad'
        });

        if (ad.promotionType === 'VIP') await invalidateCache('ads:VIP:cache:*');

        if (req.user && req.user.email) {
            logger.info(`Ad created by ${req.user.email}`);
        }

        res.status(201).json(ad);
    } catch (error) {
        next(error);
    }
};

// @desc    Update an ad (owner only)
// @route   PUT /api/ads/:id
// @access  Private
const updateAd = async (req, res, next) => {
    try {
        const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } });

        if (!ad) return res.status(404).json({ message: 'Elan tapılmadı' });

        if (ad.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'İcazəniz yoxdur' });
        }

        // Köhnə placeholder dəyərləri olan elanların redaktəsini bloklamamaq üçün
        // yalnız dəyər dəyişdiriləndə placeholder yoxlaması aparılır.
        const originalBrand = ad.brand;
        const originalModelName = ad.modelName;

        if (req.files && req.files.length > 0) {
            const uploadedUrls = req.files.map(f => f.cloudinaryUrl || `/uploads/${f.filename}`);
            let curImgs = req.body.images;
            if (curImgs === undefined || curImgs === null) {
                curImgs = ad.images || [];
            } else if (typeof curImgs === 'string') {
                try { curImgs = JSON.parse(curImgs); } catch (e) { curImgs = [curImgs]; }
            }
            if (!Array.isArray(curImgs)) curImgs = curImgs ? [curImgs] : [];
            curImgs = await dropMissingImages(curImgs);
            req.body.images = curImgs.concat(uploadedUrls);
        } else if (req.file) {
            const uploadedUrl = req.file.cloudinaryUrl || `/uploads/${req.file.filename}`;
            let curImgs = req.body.images;
            if (curImgs === undefined || curImgs === null) {
                curImgs = ad.images || [];
            } else if (typeof curImgs === 'string') {
                try { curImgs = JSON.parse(curImgs); } catch (e) { curImgs = [curImgs]; }
            }
            if (!Array.isArray(curImgs)) curImgs = curImgs ? [curImgs] : [];
            curImgs = await dropMissingImages(curImgs);
            req.body.images = curImgs.concat([uploadedUrl]);
        }
        if (typeof req.body.specs === 'string') {
            try { req.body.specs = JSON.parse(req.body.specs); } catch (e) { }
        }
        if (typeof req.body.images === 'string') {
            try { req.body.images = JSON.parse(req.body.images); } catch (e) { req.body.images = [req.body.images]; }
        }

        const allowed = ['category', 'brand', 'modelName', 'price', 'condition', 'description', 'images',
            'city', 'region', 'contactPhone', 'specs', 'yaddas', 'ram'];
        const adminOnlyAllowed = ['status'];
        validateAllowedFields(req.body, req.user.role === 'admin' ? allowed.concat(adminOnlyAllowed) : allowed, 'body');

        allowed.forEach(field => {
            if (req.body[field] !== undefined) {
                if (['brand', 'modelName', 'description', 'city', 'region', 'contactPhone'].includes(field)) {
                    const maxLength = field === 'description' ? 5000 : 120;
                    const sanitized = sanitizePlainText(req.body[field], { maxLength, allowEmpty: field !== 'brand' && field !== 'modelName' });
                    if (sanitized === null) throw httpError(400, { message: `${field} düzgün deyil` });
                    if (field === 'contactPhone' && sanitized) {
                        try {
                            ad.contactPhone = normalizePhone(sanitized);
                        } catch (pErr) {
                            throw httpError(400, { message: pErr.message || 'Düzgün əlaqə nömrəsi daxil edin.' });
                        }
                    } else {
                        ad[field] = sanitized;
                    }
                } else if (field === 'category') {
                    ad.category = readEnum(req.body.category, ALLOWED_CATEGORIES, { fieldName: 'category', required: true, maxLength: 80 });
                } else if (field === 'images') {
                    const cleanImages = sanitizeUrlArray(req.body.images || []);
                    if (cleanImages === null) throw httpError(400, { message: 'Şəkil URL-ləri düzgün deyil' });
                    ad.images = (cleanImages.length > 0) ? cleanImages : ad.images;
                } else if (field === 'specs') {
                    ad.specs = sanitizeSpecs(req.body.specs);
                    if (ad.specs?.memory) ad.yaddas = ad.specs.memory;
                    if (ad.specs?.ram) ad.ram = ad.specs.ram;
                } else if (field === 'yaddas' || field === 'ram') {
                    const cleanVal = req.body[field] ? sanitizePlainText(String(req.body[field]), { maxLength: 80 }) : null;
                    ad[field] = cleanVal;
                    if (field === 'yaddas') {
                        if (!ad.specs) ad.specs = {};
                        ad.specs.memory = cleanVal;
                    }
                    if (field === 'ram') {
                        if (!ad.specs) ad.specs = {};
                        ad.specs.ram = cleanVal;
                    }
                } else if (field === 'price') {
                    const nextPrice = Number(req.body.price);
                    if (!Number.isFinite(nextPrice) || nextPrice <= 0) throw httpError(400, { message: 'Qiymət düzgün deyil' });
                    ad.price = nextPrice;
                } else if (field === 'condition') {
                    let normalized = null;
                    if (req.body.condition) {
                        const raw = String(req.body.condition).trim();
                        if (raw === 'yeni' || raw === 'Yeni') normalized = 'Yeni';
                        else if (raw === 'islenmis' || raw === 'İşlənmiş') normalized = 'İşlənmiş';
                        else if (raw === 'temir-olunub' || raw === 'Təmir olunub') normalized = 'Təmir olunub';
                        else if (raw !== '') normalized = sanitizePlainText(raw, { maxLength: 50 });
                    }
                    ad.condition = normalized;
                } else {
                    ad[field] = req.body[field];
                }
            }
        });
        if (req.body.brand !== undefined && isPlaceholderBrand(ad.brand) && ad.brand !== originalBrand) {
            throw httpError(400, { message: CONCRETE_BRAND_MODEL_MESSAGE });
        }
        if (req.body.modelName !== undefined && isPlaceholderModel(ad.modelName) && ad.modelName !== originalModelName) {
            throw httpError(400, { message: CONCRETE_BRAND_MODEL_MESSAGE });
        }
        if (req.user.role === 'admin') {
            adminOnlyAllowed.forEach((field) => {
                if (req.body[field] !== undefined) {
                    if (!['pending', 'active', 'rejected', 'sold', 'archived', DELETED_AD_STATUS].includes(req.body[field])) {
                        throw httpError(400, { message: 'Yanlış elan statusu' });
                    }
                    ad[field] = req.body[field];
                }
            });
        }

        const updated = await ad.save();
        await invalidateCache('ads:VIP:cache:*');
        res.json(updated);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete an ad (owner only)
// @route   DELETE /api/ads/:id
// @access  Private
const deleteAd = async (req, res, next) => {
    try {
        const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } });

        if (!ad) return res.status(404).json({ message: 'Elan tapılmadı' });

        if (ad.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'İcazəniz yoxdur' });
        }

        await softDeleteAd({ ad, deletedBy: req.user._id });
        await invalidateCache('ads:VIP:cache:*');
        res.json({ message: 'Elan silindi' });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's ads
// @route   GET /api/ads/my
// @access  Private
const getMyAds = async (req, res, next) => {
    try {
        validateAllowedFields(req.query, ['status', 'page', 'limit'], 'query');
        const { status, page = 1, limit = 20 } = req.query;
        const paging = safePageLimit({ page, limit }, { defaultLimit: 20, maxLimit: 100 });
        const filter = { author: req.user._id, status: { $ne: DELETED_AD_STATUS } };
        if (status && status !== DELETED_AD_STATUS) {
            filter.status = readEnum(status, ['pending', 'active', 'rejected', 'sold', 'archived', 'expired'], { fieldName: 'status', required: true, maxLength: 20 });
        }

        const total = await Ad.countDocuments(filter);
        const ads = await Ad.find(filter)
            .sort({ createdAt: -1 })
            .skip(paging.skip)
            .limit(paging.limit);

        const totalPages = Math.ceil(total / paging.limit);
        res.json({
            ads,
            page: paging.page,
            limit: paging.limit,
            totalAds: total,
            totalPages,
            hasNextPage: paging.page < totalPages,
            hasPreviousPage: paging.page > 1
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Boost an ad (BumpUp / VIP / PRO)
// @route   POST /api/ads/:id/boost
// @access  Private
const boostAd = async (req, res, next) => {
    try {
        validateAllowedFields(req.body, ['promotionType', 'idempotencyKey'], 'body');
        const { promotionType } = req.body;
        const id = req.params.id;

        const idempotencyKey = readString(req.body?.idempotencyKey || req.get('Idempotency-Key') || req.get('X-Idempotency-Key') || '', {
            fieldName: 'idempotencyKey',
            maxLength: 120
        });

        // 1. ƏVVƏLDƏ CLAIM (sətir 620-dən əvvəl):
        if (idempotencyKey) {
            const existingClaim = await BoostIdempotency.findOne({ user: req.user._id, ad: id, idempotencyKey });
            if (existingClaim) {
                if (existingClaim.status === 'processing' || existingClaim.status === 'completed') {
                    const resp = existingClaim.response || existingClaim.responsePayload || { message: 'Bu əməliyyat artıq icra olunur' };
                    return res.json({ ...resp, idempotent: true });
                }
                if (existingClaim.status === 'failed') {
                    await BoostIdempotency.deleteOne({ _id: existingClaim._id });
                }
            }
            // Atomik claim yarat
            try {
                await BoostIdempotency.create({
                    user: req.user._id,
                    ad: id,
                    idempotencyKey,
                    status: 'processing'
                });
            } catch (claimErr) {
                if (claimErr.code === 11000) {
                    const concurrentClaim = await BoostIdempotency.findOne({ user: req.user._id, ad: id, idempotencyKey });
                    const resp = concurrentClaim?.response || concurrentClaim?.responsePayload || { message: 'Bu əməliyyat artıq icra olunur' };
                    return res.json({ ...resp, idempotent: true });
                }
                throw claimErr;
            }
        }

        if (!BOOST_PRICES[promotionType]) {
            if (idempotencyKey) await BoostIdempotency.deleteOne({ user: req.user._id, ad: id, idempotencyKey }).catch(() => { });
            return res.status(400).json({ message: 'Yanlış promosyon növü' });
        }

        const oldAd = await Ad.findOne({ _id: id, status: { $ne: DELETED_AD_STATUS } }).select(
            '_id author status isBoosted promotionType promotionStartedAt promotionExpiresAt boostedAt boostCount publishedAt expiresAt brand modelName'
        );
        if (!oldAd) {
            if (idempotencyKey) await BoostIdempotency.deleteOne({ user: req.user._id, ad: id, idempotencyKey }).catch(() => { });
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        if (oldAd.author.toString() !== req.user._id.toString()) {
            if (idempotencyKey) await BoostIdempotency.deleteOne({ user: req.user._id, ad: id, idempotencyKey }).catch(() => { });
            return res.status(403).json({ message: 'İcazəniz yoxdur' });
        }

        if (oldAd.status !== 'active') {
            if (idempotencyKey) await BoostIdempotency.deleteOne({ user: req.user._id, ad: id, idempotencyKey }).catch(() => { });
            return res.status(400).json({ message: 'Yalnız aktiv elanlar reklam edilə bilər' });
        }

        const cost = BOOST_PRICES[promotionType];
        const days = BOOST_DAYS[promotionType];

        let responsePayload;
        let session = null;
        try {
            session = await mongoose.startSession();
            session.startTransaction();

            const user = await User.findById(req.user._id).session(session);
            if (!user || user.walletBalance < cost) {
                throw httpError(400, {
                    message: 'Balans kifayət deyil',
                    required: cost,
                    current: user?.walletBalance || 0
                });
            }

            const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } }).session(session);
            if (!ad) throw httpError(404, { message: 'Elan tapılmadı' });
            if (ad.status !== 'active') {
                throw httpError(400, { message: 'Yalnız aktiv elanlar reklam edilə bilər' });
            }

            // Deduct user wallet balance with session
            user.walletBalance -= cost;
            await user.save({ session });

            // Update ad promotion with session
            const now = new Date();
            const currentPromoBase = ad.promotionExpiresAt && ad.promotionExpiresAt > now
                ? new Date(ad.promotionExpiresAt)
                : now;
            const expiresAt = new Date(currentPromoBase);
            expiresAt.setDate(expiresAt.getDate() + days);

            const updateData = {
                isBoosted: true,
                promotionType: promotionType || 'premium',
                promotionStartedAt: ad.promotionStartedAt || now,
                promotionExpiresAt: expiresAt,
                boostedAt: now,
                boostCount: (oldAd.boostCount || ad.boostCount || 0) + 1
            };
            if (!ad.publishedAt) updateData.publishedAt = now;
            if (!ad.expiresAt) updateData.expiresAt = new Date(now.getTime() + Number(process.env.NORMAL_LISTING_LIFETIME_DAYS || 30) * 24 * 60 * 60 * 1000);

            const updatedAd = await Ad.findOneAndUpdate(
                { _id: id },
                { $set: updateData },
                { new: true, session }
            );

            // Log transaction with session
            await Transaction.create([{
                user: user._id,
                amount: -cost,
                type: 'ad_boost',
                description: `${promotionType} promosyonu — ${updatedAd.brand || ad.brand} ${updatedAd.modelName || ad.modelName}`,
                ad: updatedAd._id,
                balanceAfter: user.walletBalance
            }], { session });

            // Notification with session
            await Notification.create([{
                user: user._id,
                type: 'promo',
                title: `${promotionType} aktivləşdirildi! ⚡`,
                body: `Elanınız ${days} gün ərzində ${promotionType} kimi görünəcək.`,
                link: `/cabinet.html#my-ads`,
                relatedId: updatedAd._id,
                relatedType: 'Ad'
            }], { session });

            responsePayload = {
                message: `${promotionType} uğurla aktivləşdirildi`,
                ad: updatedAd,
                walletBalance: user.walletBalance
            };

            // Save idempotency key record with session
            if (idempotencyKey) {
                await BoostIdempotency.updateOne(
                    { user: user._id, ad: updatedAd._id, idempotencyKey },
                    {
                        status: 'completed',
                        promotionType,
                        cost,
                        response: responsePayload,
                        responsePayload
                    },
                    { session }
                );
            }

            await session.commitTransaction();
        } catch (error) {
            if (session) {
                await session.abortTransaction().catch(() => { });
            }

            // If concurrent duplicate idempotency key arrived:
            if (error.code === 11000 && idempotencyKey) {
                const existing = await BoostIdempotency.findOne({ user: req.user._id, idempotencyKey });
                if (existing && existing.responsePayload) {
                    return res.status(200).json({
                        ...existing.responsePayload,
                        idempotent: true
                    });
                }
            }

            // Fallback for standalone MongoDB environments without replica set
            const isTxUnsupported = Boolean(
                error &&
                (error.message?.includes('replica set member') ||
                    error.message?.includes('Transaction numbers are only allowed') ||
                    error.code === 20 ||
                    error.codeName === 'IllegalOperation')
            );
            if (isTxUnsupported) {
                logger.warn('MongoDB transactions not supported on current topology; executing boost with compensating rollback');
                let userDeducted = false;
                let transactionId = null;
                let notificationId = null;
                try {
                    const user = await User.findById(req.user._id);
                    if (!user || user.walletBalance < cost) {
                        throw httpError(400, { message: 'Balans kifayət deyil', required: cost, current: user?.walletBalance || 0 });
                    }
                    user.walletBalance -= cost;
                    await user.save();
                    userDeducted = true;

                    const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } });
                    if (!ad) throw httpError(404, { message: 'Elan tapılmadı' });
                    if (ad.status !== 'active') throw httpError(400, { message: 'Yalnız aktiv elanlar reklam edilə bilər' });

                    const now = new Date();
                    const currentPromoBase = ad.promotionExpiresAt && ad.promotionExpiresAt > now ? new Date(ad.promotionExpiresAt) : now;
                    const expiresAt = new Date(currentPromoBase);
                    expiresAt.setDate(expiresAt.getDate() + days);

                    const updateData = {
                        isBoosted: true,
                        promotionType: promotionType || 'premium',
                        promotionStartedAt: ad.promotionStartedAt || now,
                        promotionExpiresAt: expiresAt,
                        boostedAt: now,
                        boostCount: (oldAd.boostCount || ad.boostCount || 0) + 1
                    };
                    if (!ad.publishedAt) updateData.publishedAt = now;
                    if (!ad.expiresAt) updateData.expiresAt = new Date(now.getTime() + Number(process.env.NORMAL_LISTING_LIFETIME_DAYS || 30) * 24 * 60 * 60 * 1000);

                    const updatedAd = await Ad.findOneAndUpdate(
                        { _id: id },
                        { $set: updateData },
                        { new: true }
                    );

                    const transaction = await Transaction.create({
                        user: user._id,
                        amount: -cost,
                        type: 'ad_boost',
                        description: `${promotionType} promosyonu — ${updatedAd.brand || ad.brand} ${updatedAd.modelName || ad.modelName}`,
                        ad: updatedAd._id,
                        balanceAfter: user.walletBalance
                    });
                    transactionId = transaction?._id;

                    const notification = await Notification.create({
                        user: user._id,
                        type: 'promo',
                        title: `${promotionType} aktivləşdirildi! ⚡`,
                        body: `Elanınız ${days} gün ərzində ${promotionType} kimi görünəcək.`,
                        link: `/cabinet.html#my-ads`,
                        relatedId: updatedAd._id,
                        relatedType: 'Ad'
                    });
                    notificationId = notification?._id;

                    responsePayload = {
                        message: `${promotionType} uğurla aktivləşdirildi`,
                        ad: updatedAd,
                        walletBalance: user.walletBalance
                    };

                    // 3. SUCCESS-də:
                    if (idempotencyKey) {
                        await BoostIdempotency.updateOne(
                            { user: user._id, ad: updatedAd._id, idempotencyKey },
                            {
                                status: 'completed',
                                promotionType,
                                cost,
                                response: responsePayload,
                                responsePayload
                            }
                        );
                    }
                } catch (fallbackErr) {
                    // 2. FALLBACK CATCH BLOK: FULL COMPENSATION
                    if (userDeducted) {
                        try {
                            await User.updateOne({ _id: req.user._id }, { $inc: { walletBalance: cost } });
                        } catch (e) {
                            console.error('CRITICAL rollback User failed', e);
                        }
                    }
                    try {
                        await Ad.updateOne(
                            { _id: id },
                            {
                                $set: {
                                    isBoosted: Boolean(oldAd.isBoosted),
                                    promotionType: oldAd.promotionType || 'none',
                                    promotionStartedAt: oldAd.promotionStartedAt || null,
                                    promotionExpiresAt: oldAd.promotionExpiresAt || null,
                                    boostedAt: oldAd.boostedAt || null,
                                    boostCount: oldAd.boostCount || 0,
                                    publishedAt: oldAd.publishedAt,
                                    expiresAt: oldAd.expiresAt
                                }
                            }
                        );
                    } catch (e) {
                        console.error('CRITICAL Ad rollback failed', e);
                    }
                    try {
                        if (transactionId) {
                            await Transaction.deleteOne({ _id: transactionId });
                        }
                    } catch (e) {
                        console.error('CRITICAL rollback Transaction failed', e);
                    }
                    try {
                        if (notificationId) {
                            await Notification.deleteOne({ _id: notificationId });
                        }
                    } catch (e) {
                        console.error('CRITICAL rollback Notification failed', e);
                    }
                    if (idempotencyKey) {
                        try {
                            await BoostIdempotency.updateOne(
                                { user: req.user._id, ad: id, idempotencyKey },
                                { status: 'failed', error: fallbackErr.message }
                            );
                        } catch (e) {
                            console.error('CRITICAL idempotency failed status error', e);
                        }
                    }
                    throw fallbackErr;
                }
            } else {
                if (idempotencyKey) {
                    try {
                        await BoostIdempotency.updateOne(
                            { user: req.user._id, ad: id, idempotencyKey },
                            { status: 'failed', error: error.message }
                        );
                    } catch (e) {
                        console.error('CRITICAL idempotency failed status error', e);
                    }
                }
                throw error;
            }
        } finally {
            if (session) {
                await session.endSession().catch(() => { });
            }
        }

        await invalidateCache('ads:VIP:cache:*');
        if (responsePayload) res.json(responsePayload);

    } catch (error) {
        if (error.payload) {
            return res.status(error.status || 500).json(error.payload);
        }
        next(error);
    }
};

// @desc    Toggle favorite (add/remove)
// @route   POST /api/ads/:id/favorite
// @access  Private
const toggleFavorite = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        const adId = req.params.id;
        const adExists = await Ad.findOne({ _id: adId, ...activeListingFilter(new Date()) });

        if (!adExists) return res.status(404).json({ message: 'Elan tapılmadı' });

        const alreadyFavorite = user.favorites.includes(adId);
        if (!alreadyFavorite) {
            const updateRes = await User.updateOne(
                { _id: req.user._id, favorites: { $ne: adId } },
                { $addToSet: { favorites: adId } }
            );
            if (updateRes.modifiedCount > 0) {
                await Ad.updateOne({ _id: adId, status: { $ne: DELETED_AD_STATUS } }, { $inc: { favorites: 1 } });
            }
        } else {
            const updateRes = await User.updateOne(
                { _id: req.user._id, favorites: adId },
                { $pull: { favorites: adId } }
            );
            if (updateRes.modifiedCount > 0) {
                await Ad.updateOne({ _id: adId, status: { $ne: DELETED_AD_STATUS } }, { $inc: { favorites: -1 } });
            }
        }

        const updatedUser = await User.findById(req.user._id).select('favorites');
        res.json({ favorites: updatedUser.favorites });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's favorite ads
// @route   GET /api/ads/favorites
// @access  Private
const getFavoriteAds = async (req, res, next) => {
    try {
        const favoriteIds = (req.user.favorites || []).map((favoriteId) => favoriteId.toString());

        if (!favoriteIds.length) {
            return res.json({ ads: [], total: 0 });
        }

        const ads = await Ad.find({ _id: { $in: favoriteIds }, ...activeListingFilter(new Date()) })
            .populate('author', 'name lastName email avatar phone')
            .populate('store', 'storeName logoUrl isVerified rating');

        const adsById = new Map(ads.map((ad) => [ad._id.toString(), ad]));
        const orderedAds = favoriteIds
            .map((favoriteId) => adsById.get(favoriteId))
            .filter(Boolean);

        res.json({ ads: orderedAds, total: orderedAds.length });
    } catch (error) {
        next(error);
    }
};

// @desc    Request VIP / PRO promotion for an existing ad
// @route   POST /api/ads/:id/request-promotion
// @access  Private
const requestAdPromotion = async (req, res, next) => {
    try {
        validateAllowedFields(req.body, ['promotionType', 'type', 'note', 'days'], 'body');
        const reqType = String(req.body.promotionType || req.body.type || 'VIP').trim().toUpperCase();
        if (!['VIP', 'PRO', 'PREMIUM'].includes(reqType)) {
            return res.status(400).json({ message: 'Yanlış promosiya növü. Yalnız VIP və ya PRO seçilə bilər.' });
        }
        const cleanType = reqType === 'PREMIUM' ? 'PRO' : reqType;

        const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } });
        if (!ad) {
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        // Must be the author or an admin
        if (String(ad.author) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bu elan üçün sorğu göndərmək hüququnuz yoxdur' });
        }

        ad.promotionRequest = cleanType;
        ad.promotionRequestStatus = 'pending';
        ad.promotionRequestedAt = new Date();
        ad.promotionRequestNote = String(req.body.note || '').trim().slice(0, 300);
        await ad.save();

        await Notification.create({
            user: req.user._id,
            type: 'ad_status',
            title: `${cleanType} Sorğunuz Göndərildi 🚀`,
            body: `"${ad.brand} ${ad.modelName}" elanınız üçün ${cleanType} statusu sorğusu moderatora göndərildi. Təsdiq edildikdə bildiriş alacaqsınız.`,
            link: '/cabinet.html#my-ads'
        });

        res.json({
            success: true,
            message: `${cleanType} sorğunuz uğurla göndərildi. Admin tərəfindən baxıldıqdan sonra aktivləşdiriləcək.`,
            ad: {
                _id: ad._id,
                promotionRequest: ad.promotionRequest,
                promotionRequestStatus: ad.promotionRequestStatus
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Use referral bonus (bump or VIP) on an ad
// @route   POST /api/ads/:id/use-bonus
// @access  Private
const useAdBonus = async (req, res, next) => {
    try {
        validateAllowedFields(req.body, ['bonusType'], 'body');
        const bonusType = String(req.body.bonusType || '').trim().toLowerCase();
        const id = req.params.id;

        if (!['bump', 'vip'].includes(bonusType)) {
            return res.status(400).json({ message: 'Yanlış bonus növü. "bump" və ya "vip" seçilməlidir.' });
        }

        const ad = await Ad.findOne({ _id: id, status: { $ne: DELETED_AD_STATUS } });
        if (!ad) {
            return res.status(404).json({ message: 'Elan tapılmadı' });
        }

        if (String(ad.author) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bu elan üçün bonus tətbiq etmək hüququnuz yoxdur' });
        }

        if (ad.status !== 'active') {
            return res.status(400).json({ message: 'Yalnız aktiv elanlar üçün bonus istifadə edilə bilər' });
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: 'İstifadəçi tapılmadı' });
        }

        const now = new Date();

        if (bonusType === 'bump') {
            if (!user.referralBumps || user.referralBumps < 1) {
                return res.status(400).json({ message: 'Balansınızda "İrəli çək" bonusu yoxdur' });
            }

            user.referralBumps -= 1;
            await user.save();

            // Bump ad to top
            ad.createdAt = now;
            ad.boostedAt = now;
            ad.isBoosted = true;
            ad.promotionType = 'BumpUp';
            ad.promotionStartedAt = now;
            ad.promotionExpiresAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
            ad.boostCount = (ad.boostCount || 0) + 1;
            await ad.save();

            await Transaction.create({
                user: user._id,
                amount: 0,
                type: 'ad_boost',
                description: `İrəli çək bonusu istifadə edildi — ${ad.brand || ''} ${ad.modelName || ''}`
            });

            await Notification.create({
                user: user._id,
                type: 'promo',
                title: 'Elanınız irəli çəkildi! 🚀',
                body: `${ad.brand || ''} ${ad.modelName || ''} elanınız referral bonusu ilə ən ön sıraya çəkildi.`,
                link: `/elan-detail.html?id=${ad._id}`
            });

            await invalidateCache('ads:VIP:cache:*').catch(() => { });

            return res.json({
                success: true,
                message: 'Elanınız uğurla ən ön sıraya çəkildi! 🚀',
                referralBumps: user.referralBumps,
                referralVips: user.referralVips || 0,
                ad
            });
        }

        if (bonusType === 'vip') {
            if (!user.referralVips || user.referralVips < 1) {
                return res.status(400).json({ message: 'Balansınızda 1 həftəlik VIP bonusu yoxdur' });
            }

            user.referralVips -= 1;
            await user.save();

            const currentPromoBase = ad.promotionExpiresAt && ad.promotionExpiresAt > now
                ? new Date(ad.promotionExpiresAt)
                : now;
            const expiresAt = new Date(currentPromoBase);
            expiresAt.setDate(expiresAt.getDate() + 7); // 1 week

            ad.isBoosted = true;
            ad.promotionType = 'VIP';
            ad.promotionStartedAt = ad.promotionStartedAt || now;
            ad.promotionExpiresAt = expiresAt;
            ad.boostedAt = now;
            ad.boostCount = (ad.boostCount || 0) + 1;
            await ad.save();

            await Transaction.create({
                user: user._id,
                amount: 0,
                type: 'ad_boost',
                description: `1 həftəlik VIP bonusu istifadə edildi — ${ad.brand || ''} ${ad.modelName || ''}`
            });

            await Notification.create({
                user: user._id,
                type: 'promo',
                title: '1 Həftəlik VIP Aktivləşdirildi! 👑',
                body: `${ad.brand || ''} ${ad.modelName || ''} elanınız 7 gün ərzində VIP bölməsində vurğulanacaq.`,
                link: `/elan-detail.html?id=${ad._id}`
            });

            await invalidateCache('ads:VIP:cache:*').catch(() => { });

            return res.json({
                success: true,
                message: 'Elanınız 1 həftəlik VIP statusu qazandı! 👑',
                referralBumps: user.referralBumps || 0,
                referralVips: user.referralVips,
                ad
            });
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Activate an inactive/expired/archived ad (owner only or admin)
// @route   POST /api/ads/:id/activate
// @access  Private
const activateAd = async (req, res, next) => {
    try {
        const ad = await Ad.findOne({ _id: req.params.id, status: { $ne: DELETED_AD_STATUS } });
        if (!ad) return res.status(404).json({ message: 'Elan tapılmadı' });

        if (ad.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'İcazəniz yoxdur' });
        }

        const User = require('../models/User');
        const userDoc = await User.findById(req.user._id).select('activePackage packageExpiresAt role');
        let maxActiveAds = 2;
        if (userDoc) {
            if (userDoc.role === 'admin') {
                maxActiveAds = 99999;
            } else if (userDoc.activePackage && userDoc.packageExpiresAt && new Date(userDoc.packageExpiresAt) > new Date()) {
                const pkg = String(userDoc.activePackage).toUpperCase();
                if (pkg === 'MINI' || pkg === 'SELLER_MINI') maxActiveAds = 15;
                else if (pkg === 'PLUS' || pkg === 'SELLER_PLUS') maxActiveAds = 40;
                else if (pkg === 'MAX' || pkg === 'SELLER_MAX') maxActiveAds = 90;
                else if (pkg === 'PRO') maxActiveAds = 25;
                else if (pkg === 'VIP') maxActiveAds = 10;
            }
        }

        const currentActiveCount = await Ad.countDocuments({
            author: req.user._id,
            status: { $in: ['active', 'pending'] },
            _id: { $ne: ad._id }
        });

        if (currentActiveCount >= maxActiveAds) {
            return res.status(403).json({
                error: `Limit doldu (${maxActiveAds} aktiv elan). Daha çox elan üçün paketinizi yüksəldin.`,
                message: `Mövcud paketiniz üzrə eyni anda maksimum ${maxActiveAds} aktiv elan yerləşdirə bilərsiniz. Daha çox elan üçün paketinizi yüksəldin.`
            });
        }

        const now = new Date();
        ad.status = 'active';
        ad.publishedAt = now;
        ad.expiresAt = new Date(now.getTime() + Number(process.env.NORMAL_LISTING_LIFETIME_DAYS || 30) * 24 * 60 * 60 * 1000);
        ad.expiredAt = null;
        ad.deletedAt = null;
        ad.deletedBy = null;

        await ad.save();

        await invalidateCache('ads:*');
        await invalidateCache('ads:VIP:cache:*');
        await invalidateCache('ads:PRO:cache:*');
        await invalidateCache('ads:cache:*');
        await invalidateCache('ads:search:*');

        res.json({
            success: true,
            message: 'Elan uğurla aktivləşdirildi və 30 gün müddətinə dərc olundu.',
            data: ad
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getAds, getAdById, trackAdView, createAd, updateAd, deleteAd, getMyAds, boostAd, toggleFavorite, getFavoriteAds, requestAdPromotion, useAdBonus, activateAd };
