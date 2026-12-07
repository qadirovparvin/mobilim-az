/**
 * Kredit xidmətləri konfiqurasiyası — TƏK MƏNBƏ.
 * Qiymətlər kredit ilə ifadə olunur; ödəniş istifadəçinin kredit balansından çıxılır.
 */
const SERVICES = {
    FLASH_BOOST: {
        credits: 1,
        icon: 'fas fa-bolt',
        label: 'Flash Boost',
        desc: 'Elan ən önə çəkilir + 3 gün ərzində 3 dəfə irəli çəkilir (start, +24s, +48s).'
    },
    URGENT_SALE: {
        credits: 2,
        icon: 'fas fa-fire',
        label: 'Təcili Satış',
        desc: 'Elanda 3 gün ərzində "Təcili Satış" nişanı görünür.'
    },
    VIP_SHOWCASE_3: {
        credits: 2,
        icon: 'fas fa-crown',
        label: '3 Günlük VIP Vitrini',
        desc: 'Elan 3 gün ərzində VIP vitrində ön planda göstərilir.'
    },
    VIP_SHOWCASE_7: {
        credits: 4,
        icon: 'fas fa-crown',
        label: '7 Günlük VIP Vitrini',
        desc: 'Elan 7 gün ərzində VIP vitrində ön planda göstərilir.'
    },
    SMART_BOOST: {
        credits: 2,
        icon: 'fas fa-brain',
        label: 'Smart Boost',
        desc: 'AI ən optimal saatı seçir və elanı məhz o vaxt ən önə çəkir.'
    },
    DOMINANCE_24H: {
        credits: 5,
        icon: 'fas fa-trophy',
        label: 'Dominance 24h',
        desc: '24 saat ərzində axtarış nəticələrində Top 3-də sabit yer.'
    }
};

const SERVICE_KEYS = Object.keys(SERVICES);

// Paket → kredit miqdarı (walletController ilə eyni)
const PACKAGE_CREDITS = { MINI: 12, PLUS: 30, MAX: 70, VIP: 30, PRO: 70 };

// Yeniləmədə köhnə abunəlik kreditinin 30%-i (maks 10) növbəti perioda keçir
const RENEWAL_CARRYOVER_PERCENT = 0.30;
const RENEWAL_CARRYOVER_MAX = 10;

// Müddəti bitəndə: 30% (maks 5) YANMIR — daimi balansa (permanentCredits) keçir
const EXPIRY_TRANSFER_PERCENT = 0.30;
const EXPIRY_TRANSFER_MAX = 5;

module.exports = { SERVICES, SERVICE_KEYS, PACKAGE_CREDITS, RENEWAL_CARRYOVER_PERCENT, RENEWAL_CARRYOVER_MAX, EXPIRY_TRANSFER_PERCENT, EXPIRY_TRANSFER_MAX };
