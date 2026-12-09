/**
 * Standart (kataloqda olan) marka və modellər — "Digər markalar" / "Digər modellər"
 * filtrinin backend tərəfdə işləməsi üçün istisna siyahısı.
 *
 * Frontend: `Front end/JS/catalog.js` və `Front end/JS/filters.js` (CATEGORY_CATALOG)
 * ilə sinxron saxlanılır. Yeni marka/model əlavə olunanda buranı da yeniləyin.
 */
const BRAND_MODELS = {
    Apple: [
        // Telefon
        'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
        'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
        'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
        'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
        'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
        'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11',
        'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X',
        'iPhone SE (3rd gen)', 'iPhone SE (2nd gen)',
        'iPhone 8 Plus', 'iPhone 8', 'iPhone 7 Plus', 'iPhone 7',
        // Planşet (iPhone elanı kimi yerləşdirilə bilər)
        'iPad Pro', 'iPad Air', 'iPad mini', 'iPad',
        'iPad Pro 13" (M4)', 'iPad Pro 11" (M4)', 'iPad Pro 13" (M2)', 'iPad Pro 11" (M2)',
        'iPad Air 13" (M2)', 'iPad Air 11" (M2)', 'iPad Air (M1)', 'iPad Air (5th gen)',
        'iPad mini 7', 'iPad mini 6', 'iPad (10th gen)', 'iPad (9th gen)', 'iPad (8th gen)',
        // Qulaqlıq
        'AirPods Pro 2', 'AirPods 4', 'AirPods 3', 'AirPods Max (USB-C)', 'AirPods Max',
        'AirPods Pro', 'AirPods 2',
        // Aksesuar
        'Apple 20W USB-C', 'Apple 30W MagSafe', 'Apple 35W Dual',
        'MagSafe Charger', 'MagSafe Battery Pack', 'iPhone Case',
        // Qoruyucu / Kabro
        'iPhone 16 seriyası üçün', 'iPhone 15 seriyası üçün', 'iPhone 14 seriyası üçün',
        'iPhone 13 seriyası üçün', 'MagSafe korpus', 'Dəri korpus', 'Silikon korpus'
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
        'Galaxy Note 20 Ultra', 'Galaxy Note 20',
        // Planşet
        'Galaxy Tab S9 Ultra', 'Galaxy Tab S9+', 'Galaxy Tab S9', 'Galaxy Tab S9 FE',
        'Galaxy Tab S8 Ultra', 'Galaxy Tab S8+', 'Galaxy Tab S8',
        'Galaxy Tab S7 FE', 'Galaxy Tab S7+', 'Galaxy Tab S7',
        'Galaxy Tab A9+', 'Galaxy Tab A9', 'Galaxy Tab A8', 'Galaxy Tab A7 Lite',
        // Qulaqlıq
        'Galaxy Buds3 Pro', 'Galaxy Buds3', 'Galaxy Buds2 Pro', 'Galaxy Buds2',
        'Galaxy Buds FE', 'Galaxy Buds Live',
        // Aksesuar
        'Samsung 25W Super Fast', 'Samsung 45W Power Adapter',
        'Samsung Wireless Trio', 'Samsung Power Bank 10000mAh',
        // Qoruyucu / Kabro
        'Galaxy S seriyası üçün', 'Galaxy A seriyası üçün',
        'Galaxy Z Fold/Flip üçün'
    ],
    Xiaomi: [
        'Xiaomi 14 Ultra', 'Xiaomi 14 Pro', 'Xiaomi 14',
        'Xiaomi 13 Ultra', 'Xiaomi 13 Pro', 'Xiaomi 13',
        'Xiaomi 12 Pro', 'Xiaomi 12', 'Xiaomi 12 Lite',
        'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13',
        'Redmi Note 12 Pro+', 'Redmi Note 12 Pro', 'Redmi Note 12',
        'Redmi 13C', 'Redmi 12', 'Redmi 10C',
        'POCO X6 Pro', 'POCO X6', 'POCO X5 Pro', 'POCO X5',
        'POCO M6 Pro', 'POCO M5', 'POCO F5 Pro', 'POCO F5',
        // Planşet
        'Xiaomi Pad 6S Pro', 'Xiaomi Pad 6 Pro', 'Xiaomi Pad 6',
        'Xiaomi Pad 5 Pro', 'Xiaomi Pad 5',
        'Redmi Pad SE', 'Redmi Pad Pro', 'Redmi Pad',
        // Qulaqlıq
        'Buds 5 Pro', 'Buds 5', 'Buds 4 Pro', 'Buds 4',
        'Redmi Buds 6 Pro', 'Redmi Buds 6', 'Redmi Buds 5 Pro',
        // Aksesuar
        'Xiaomi 67W Turbo', 'Xiaomi 120W HyperCharge',
        'Xiaomi Power Bank 10000mAh', 'Xiaomi Power Bank 20000mAh',
        // Qoruyucu / Kabro
        'Redmi üçün korpus', 'POCO üçün korpus'
    ],
    Huawei: [
        'Pura 70 Ultra', 'Pura 70 Pro+', 'Pura 70 Pro', 'Pura 70',
        'Mate 60 Pro+', 'Mate 60 Pro', 'Mate 60',
        'P60 Pro', 'P60 Art', 'P60', 'P50 Pro', 'P50',
        'Nova 12 Pro', 'Nova 12 Ultra', 'Nova 12',
        'Nova 11 Pro', 'Nova 11 Ultra', 'Nova 11',
        'Nova 10 Pro', 'Nova 10 SE', 'Y90', 'Y72', 'Y62',
        // Planşet
        'MatePad Pro 13.2"', 'MatePad Pro 11"',
        'MatePad 11.5" S', 'MatePad 11.5"', 'MatePad 11"',
        'MatePad SE 11"', 'MatePad SE 10.4"',
        'MatePad T10s', 'MatePad T10',
        // Qulaqlıq
        'FreeBuds Pro 3', 'FreeBuds Pro 2', 'FreeBuds 6i',
        'FreeBuds 5i', 'FreeBuds SE 2', 'FreeLace Pro 2',
        // Aksesuar
        'Huawei 66W SuperCharge', 'Huawei 88W SuperCharge', 'Huawei SuperCharge Wireless'
    ],
    OPPO: [
        'Find X8 Pro', 'Find X8', 'Find X7 Ultra', 'Find X7',
        'Find X6 Pro', 'Find X6',
        'Reno 12 Pro', 'Reno 12 F', 'Reno 12',
        'Reno 11 Pro', 'Reno 11 F', 'Reno 11',
        'Reno 10 Pro+', 'Reno 10 Pro', 'Reno 10',
        'A3 Pro', 'A3', 'A78', 'A77', 'A55',
        // Planşet
        'Pad 2', 'Pad Air 2', 'Pad Air'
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
    ],
    Lenovo: [
        'Tab P12 Pro', 'Tab P12', 'Tab P11 Pro Gen 2',
        'Tab P11 Gen 2', 'Tab P11', 'Tab M10 Plus Gen 3',
        'Tab M10 HD Gen 2', 'Tab M8 Gen 3'
    ],
    Sony: [
        'WH-1000XM5', 'WH-1000XM4', 'WH-CH720N', 'WH-CH520',
        'WF-1000XM5', 'WF-1000XM4', 'LinkBuds S', 'LinkBuds Open',
        // Aksesuar (dinamik)
        'Sony SRS-XB13', 'Sony SRS-XB23', 'Sony SRS-XE200'
    ],
    JBL: [
        'Tune 770NC', 'Tune 760NC', 'Tune 670NC', 'Tune 520BT',
        'Live Pro 2', 'Live Flex', 'Vibe Beam', 'Free NC+',
        // Aksesuar
        'JBL Go 3', 'JBL Clip 4', 'JBL Flip 6', 'JBL Charge 5'
    ],
    Baseus: [
        'Bowie EZ10', 'Bowie MA10', 'Bowie WM02',
        'Encok W04', 'Encok H04',
        // Aksesuar
        'Baseus 65W GaN', 'Baseus 20000mAh', 'Baseus 30000mAh', 'Baseus Blade 100W'
    ],
    Anker: [
        'Anker 65W GaN', 'Anker 30W Nano',
        'Anker PowerCore 10000', 'Anker PowerCore 20000', 'Anker MagGo'
    ],
    Universal: [
        'iPhone 15/14/13 üçün korpus', 'iPhone 12/11 üçün korpus',
        'Samsung S24/S23 üçün korpus', 'Samsung A seriyası üçün korpus',
        'Xiaomi üçün korpus', 'Universal korpus', 'Şəffaf korpus',
        'Dəri korpus', 'MagSafe korpus'
    ]
};

// "Digər markalar" filtri üçün istisna siyahısı
const STANDARD_BRANDS = [...new Set(Object.keys(BRAND_MODELS).concat(['Universal']))];

module.exports = { STANDARD_BRANDS, BRAND_MODELS };
