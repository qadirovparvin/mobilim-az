/**
 * Mobilim.az — Məhsul kataloqu konfiqurasiyası (TƏK MƏNBƏ).
 *
 * Buraya yeni kateqoriya/brend/model/şəhər əlavə etməklə bütün sayt yenilənir —
 * kod dəyişikliyi lazım deyil (gələcəkdə admin panel bunu dinamik idarə edəcək).
 *
 * Struktur:
 *   catalog: { Kateqoriya: { Brend: [modellər] } }
 *   cities:  [şəhər adları] — elan formundakı şəhər siyahısı
 *
 * Qeyd: `Front end/JS/filters.js` bu kataloqu (window.MOBILIM_CATALOG) oxuyur,
 * ona görə yeni marka/model əlavə edəndə filtr səhifəsi avtomatik yenilənir.
 * `Backend/utils/standardCatalog.js` də sinxron saxlanmalıdır.
 */
window.MOBILIM_CATALOG = {
  catalog: {

  Telefon: {
    Apple: [
      'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
      'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
      'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
      'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13 mini', 'iPhone 13',
      'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12 mini', 'iPhone 12',
      'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11',
      'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X',
      'iPhone SE (3rd gen)', 'iPhone SE (2nd gen)',
      'iPhone 8 Plus', 'iPhone 8', 'iPhone 7 Plus', 'iPhone 7',
      'iPad Pro', 'iPad Air', 'iPad mini', 'iPad', 'Digər model',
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
      'Galaxy Note 20 Ultra', 'Galaxy Note 20', 'Digər model',
    ],
    Xiaomi: [
      'Xiaomi 14 Ultra', 'Xiaomi 14 Pro', 'Xiaomi 14',
      'Xiaomi 13 Ultra', 'Xiaomi 13 Pro', 'Xiaomi 13',
      'Xiaomi 12 Pro', 'Xiaomi 12', 'Xiaomi 12 Lite',
      'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13',
      'Redmi Note 12 Pro+', 'Redmi Note 12 Pro', 'Redmi Note 12',
      'Redmi 13C', 'Redmi 12', 'Redmi 10C',
      'POCO X6 Pro', 'POCO X6', 'POCO X5 Pro', 'POCO X5',
      'POCO M6 Pro', 'POCO M5', 'POCO F5 Pro', 'POCO F5', 'Digər model',
    ],
    Huawei: [
      'Pura 70 Ultra', 'Pura 70 Pro+', 'Pura 70 Pro', 'Pura 70',
      'Mate 60 Pro+', 'Mate 60 Pro', 'Mate 60',
      'P60 Pro', 'P60 Art', 'P60', 'P50 Pro', 'P50',
      'Nova 12 Pro', 'Nova 12 Ultra', 'Nova 12',
      'Nova 11 Pro', 'Nova 11 Ultra', 'Nova 11',
      'Nova 10 Pro', 'Nova 10 SE', 'Y90', 'Y72', 'Y62', 'Digər model',
    ],
    OPPO: [
      'Find X8 Pro', 'Find X8', 'Find X7 Ultra', 'Find X7',
      'Find X6 Pro', 'Find X6',
      'Reno 12 Pro', 'Reno 12 F', 'Reno 12',
      'Reno 11 Pro', 'Reno 11 F', 'Reno 11',
      'Reno 10 Pro+', 'Reno 10 Pro', 'Reno 10',
      'A3 Pro', 'A3', 'A78', 'A77', 'A55', 'Digər model',
    ],
    Vivo: [
      'X100 Ultra', 'X100 Pro', 'X100',
      'X90 Pro', 'X90',
      'V30 Pro', 'V30 Lite', 'V30',
      'V29 Pro', 'V29 Lite', 'V29',
      'V27 Pro', 'V27 Lite', 'V27',
      'Y200 Pro', 'Y200', 'Y100', 'Y78', 'Y55', 'Y36', 'Digər model',
    ],
    Honor: [
      'Magic 6 Pro', 'Magic 6 Ultimate', 'Magic 6',
      'Magic 5 Pro', 'Magic 5 Ultimate', 'Magic 5',
      '90 Smart', '90', '90 Pro',
      'X9b', 'X8b', 'X7b',
      'Play 8T', 'Play 7T', 'Play 6T', 'Digər model',
    ],
    Realme: [
      'GT 6T', 'GT 6', 'GT 5 Pro', 'GT 5',
      '12 Pro+ 5G', '12 Pro 5G', '12 5G',
      '11 Pro+ 5G', '11 Pro 5G', '11 5G',
      'C67', 'C55', 'C53', 'C35', 'C33',
      'Narzo 70 Pro', 'Narzo 60 Pro', 'Narzo 50', 'Digər model',
    ],
    Nokia: [
      'Nokia G42', 'Nokia G22', 'Nokia G21', 'Nokia G11',
      'Nokia C32', 'Nokia C22', 'Nokia C12', 'Nokia C12+',
      'Nokia XR21', 'Nokia XR20', 'Nokia 5710 XpressAudio', 'Digər model',
    ],
    OnePlus: [
      'OnePlus 12', 'OnePlus 12R', 'OnePlus 11', 'OnePlus 11R',
      'OnePlus 10 Pro', 'OnePlus 10T', 'OnePlus 9 Pro', 'OnePlus 9',
      'OnePlus Nord 4', 'OnePlus Nord 3', 'OnePlus Nord CE 4',
      'OnePlus Nord CE 3 Lite', 'OnePlus Nord N30', 'Digər model',
    ],
    Google: [
      'Pixel 9 Pro Fold', 'Pixel 9 Pro XL', 'Pixel 9 Pro', 'Pixel 9',
      'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a',
      'Pixel 7 Pro', 'Pixel 7', 'Pixel 7a',
      'Pixel 6 Pro', 'Pixel 6', 'Pixel 6a', 'Digər model',
    ],
    Motorola: [
      'Edge 50 Ultra', 'Edge 50 Pro', 'Edge 50 Fusion', 'Edge 40 Pro', 'Edge 40',
      'Razr 50 Ultra', 'Razr 50', 'Razr 40 Ultra', 'Razr 40',
      'Moto G84', 'Moto G54', 'Moto G34', 'Moto G14', 'Digər model',
    ],
    Sony: [
      'Xperia 1 VI', 'Xperia 1 V', 'Xperia 1 IV',
      'Xperia 5 V', 'Xperia 5 IV',
      'Xperia 10 VI', 'Xperia 10 V', 'Xperia 10 IV', 'Digər model',
    ],
    Asus: [
      'ROG Phone 8 Pro', 'ROG Phone 8', 'ROG Phone 7 Ultimate', 'ROG Phone 7',
      'Zenfone 11 Ultra', 'Zenfone 10', 'Zenfone 9', 'Digər model',
    ],
    Infinix: [
      'Note 40 Pro+', 'Note 40 Pro', 'Note 40', 'Note 30 Pro',
      'Zero 30', 'Zero 20', 'Hot 40 Pro', 'Hot 40', 'Smart 8', 'Digər model',
    ],
    Tecno: [
      'Camon 30 Pro', 'Camon 30', 'Camon 20 Pro', 'Camon 20',
      'Pova 6 Pro', 'Pova 6', 'Pova 5 Pro',
      'Spark 20 Pro', 'Spark 20', 'Spark 10', 'Digər model',
    ],
    Nothing: [
      'Nothing Phone (2a) Plus', 'Nothing Phone (2a)', 'Nothing Phone (2)', 'Nothing Phone (1)', 'Digər model',
    ],
    Meizu: [
      'Meizu 21 Pro', 'Meizu 21', 'Meizu 20 Pro', 'Meizu 20', 'Meizu 18 Pro', 'Digər model',
    ],
    TCL: [
      'TCL 50 Pro 5G', 'TCL 50 SE', 'TCL 40 SE', 'TCL 40 NxtPaper', 'TCL 30 SE', 'TCL 20 Pro 5G', 'Digər model',
    ],
    ZTE: [
      'ZTE Axon 50 Ultra', 'ZTE Axon 40 Ultra', 'ZTE Blade V50',
      'ZTE Nubia Z60 Ultra', 'ZTE Nubia Z50', 'ZTE Blade A73', 'Digər model',
    ],
    Alcatel: [
      'Alcatel 5V', 'Alcatel 3X (2020)', 'Alcatel 1S (2021)', 'Alcatel 1B', 'Digər model',
    ],
    'Digər': ['Digər model'],
  },

  Planşet: {
    Apple: [
      'iPad Pro 13" (M4)', 'iPad Pro 11" (M4)',
      'iPad Pro 13" (M2)', 'iPad Pro 11" (M2)',
      'iPad Air 13" (M2)', 'iPad Air 11" (M2)',
      'iPad Air (M1)', 'iPad Air (5th gen)',
      'iPad mini 7', 'iPad mini 6', 'iPad mini 5',
      'iPad (10th gen)', 'iPad (9th gen)', 'iPad (8th gen)', 'Digər model',
    ],
    Samsung: [
      'Galaxy Tab S10 Ultra', 'Galaxy Tab S10+', 'Galaxy Tab S10',
      'Galaxy Tab S9 Ultra', 'Galaxy Tab S9+', 'Galaxy Tab S9', 'Galaxy Tab S9 FE',
      'Galaxy Tab S8 Ultra', 'Galaxy Tab S8+', 'Galaxy Tab S8',
      'Galaxy Tab S7 FE', 'Galaxy Tab S7+', 'Galaxy Tab S7',
      'Galaxy Tab A9+', 'Galaxy Tab A9', 'Galaxy Tab A8', 'Galaxy Tab A7 Lite', 'Digər model',
    ],
    Xiaomi: [
      'Xiaomi Pad 7 Pro', 'Xiaomi Pad 7', 'Xiaomi Pad 6S Pro', 'Xiaomi Pad 6 Pro', 'Xiaomi Pad 6',
      'Xiaomi Pad 5 Pro', 'Xiaomi Pad 5',
      'Redmi Pad SE 8.7', 'Redmi Pad SE', 'Redmi Pad Pro', 'Redmi Pad', 'Digər model',
    ],
    Huawei: [
      'MatePad Pro 13.2"', 'MatePad Pro 11"',
      'MatePad 12 X', 'MatePad 11.5" S', 'MatePad 11.5"', 'MatePad 11"',
      'MatePad SE 11"', 'MatePad SE 10.4"',
      'MatePad T10s', 'MatePad T10', 'Digər model',
    ],
    Lenovo: [
      'Tab P12 Pro', 'Tab P12', 'Tab P11 Pro Gen 2',
      'Tab P11 Gen 2', 'Tab P11', 'Tab M11', 'Tab M10 Plus Gen 3',
      'Tab M10 HD Gen 2', 'Tab M8 Gen 3', 'Legion Tab Y700', 'Digər model',
    ],
    OPPO: [
      'Pad 3 Pro', 'Pad 2', 'Pad Air 2', 'Pad Air', 'Pad Neo', 'Pad SE', 'Digər model',
    ],
    Realme: [
      'Realme Pad 2', 'Realme Pad X', 'Realme Pad Mini', 'Realme Pad', 'Digər model',
    ],
    Honor: [
      'Honor Pad V9', 'Honor Pad 9', 'Honor Pad X9', 'Honor Pad X8a', 'Honor Pad 8', 'Digər model',
    ],
    Nokia: [
      'Nokia T21', 'Nokia T20', 'Nokia T10', 'Digər model',
    ],
    TCL: [
      'TCL NxtPaper 14', 'TCL NxtPaper 11', 'TCL Tab 10s', 'TCL Tab 10L Gen 2', 'Digər model',
    ],
    OnePlus: [
      'OnePlus Pad 2', 'OnePlus Pad', 'OnePlus Pad Go', 'Digər model',
    ],
    Google: [
      'Pixel Tablet', 'Pixel C', 'Digər model',
    ],
    Teclast: [
      'Teclast T60', 'Teclast P50', 'Teclast M50', 'Teclast T50', 'Digər model',
    ],
    'Digər': ['Digər model'],
  },

  Korpus: {
    Universal: [
      'iPhone 16/15/14/13 üçün universal', 'iPhone 12/11 üçün universal',
      'Samsung S24/S23 üçün universal', 'Samsung A seriyası üçün universal',
      'Xiaomi/Redmi üçün universal', 'Huawei üçün universal',
      'Universal korpus', 'Şəffaf korpus', 'Silikon korpus', 'Dəri korpus',
      'MagSafe korpus', 'Kitab (flip) korpus', 'Suya davamlı korpus',
      'Zərbəyə davamlı korpus', 'Digər korpus',
    ],
    Apple: [
      'iPhone 16 Pro Max üçün', 'iPhone 16 Pro üçün', 'iPhone 16 Plus üçün', 'iPhone 16 üçün',
      'iPhone 15 Pro Max üçün', 'iPhone 15 Pro üçün', 'iPhone 15 üçün',
      'iPhone 14 Pro Max üçün', 'iPhone 14 Pro üçün', 'iPhone 14 üçün',
      'iPhone 13 Pro Max üçün', 'iPhone 13 üçün',
      'iPhone 12 Pro Max üçün', 'iPhone 12 üçün',
      'iPhone 11 üçün', 'iPhone SE üçün',
      'MagSafe korpus', 'Dəri korpus', 'Silikon korpus', 'Şəffaf korpus', 'Digər korpus',
    ],
    Samsung: [
      'Galaxy S25 Ultra üçün', 'Galaxy S25+ üçün', 'Galaxy S25 üçün',
      'Galaxy S24 Ultra üçün', 'Galaxy S24+ üçün', 'Galaxy S24 üçün',
      'Galaxy S23 Ultra üçün', 'Galaxy S23 üçün',
      'Galaxy S22 üçün', 'Galaxy S21 üçün',
      'Galaxy A55 üçün', 'Galaxy A54 üçün', 'Galaxy A34 üçün', 'Galaxy A15 üçün',
      'Galaxy Z Fold 6 üçün', 'Galaxy Z Flip 6 üçün',
      'Galaxy Note 20 üçün', 'Silikon korpus', 'Digər korpus',
    ],
    Xiaomi: [
      'Xiaomi 14 Ultra üçün', 'Xiaomi 14 üçün', 'Xiaomi 13 Pro üçün', 'Xiaomi 13 üçün',
      'Xiaomi 12 üçün',
      'Redmi Note 13 Pro üçün', 'Redmi Note 13 üçün', 'Redmi Note 12 üçün',
      'Redmi 13C üçün', 'Redmi 12 üçün',
      'POCO X6 Pro üçün', 'POCO F5 üçün', 'POCO M6 Pro üçün',
      'Silikon korpus', 'Digər korpus',
    ],
    Huawei: [
      'Pura 70 üçün', 'Mate 60 Pro üçün', 'P60 Pro üçün',
      'Nova 12 üçün', 'Nova 11 üçün', 'Y90 üçün', 'Y72 üçün',
      'MatePad üçün', 'Silikon korpus', 'Digər korpus',
    ],
    OPPO: [
      'Find X8 Pro üçün', 'Find X8 üçün',
      'Reno 12 Pro üçün', 'Reno 12 üçün', 'Reno 11 üçün',
      'A3 Pro üçün', 'A78 üçün', 'A77 üçün', 'Digər korpus',
    ],
    Vivo: [
      'X100 Pro üçün', 'X100 üçün', 'V30 Pro üçün', 'V30 üçün',
      'V29 üçün', 'Y200 üçün', 'Y100 üçün', 'Y36 üçün', 'Digər korpus',
    ],
    Honor: [
      'Magic 6 Pro üçün', 'Magic 6 üçün', '90 Pro üçün', '90 üçün',
      'X9b üçün', 'X8b üçün', 'Play 8T üçün', 'Digər korpus',
    ],
    Realme: [
      'GT 6 üçün', 'GT 5 Pro üçün', '12 Pro+ üçün', '12 üçün',
      '11 Pro+ üçün', 'C67 üçün', 'C55 üçün', 'Narzo 70 Pro üçün', 'Digər korpus',
    ],
    OnePlus: [
      'OnePlus 12 üçün', 'OnePlus 12R üçün', 'OnePlus 11 üçün',
      'OnePlus 10 Pro üçün', 'Nord 4 üçün', 'Nord 3 üçün', 'Nord CE 4 üçün', 'Digər korpus',
    ],
    Google: [
      'Pixel 9 Pro XL üçün', 'Pixel 9 Pro üçün', 'Pixel 9 üçün',
      'Pixel 8 Pro üçün', 'Pixel 8 üçün', 'Pixel 8a üçün',
      'Pixel 7 Pro üçün', 'Pixel 7 üçün', 'Pixel 7a üçün', 'Digər korpus',
    ],
    Motorola: [
      'Edge 50 Ultra üçün', 'Edge 50 Pro üçün', 'Edge 40 üçün',
      'Razr 50 Ultra üçün', 'Razr 40 Ultra üçün',
      'Moto G84 üçün', 'Moto G54 üçün', 'Moto G34 üçün', 'Digər korpus',
    ],
    Nokia: [
      'Nokia G42 üçün', 'Nokia G22 üçün', 'Nokia C32 üçün',
      'Nokia C22 üçün', 'Nokia XR21 üçün', 'Nokia X30 üçün', 'Digər korpus',
    ],
    Sony: [
      'Xperia 1 VI üçün', 'Xperia 1 V üçün', 'Xperia 5 V üçün',
      'Xperia 10 VI üçün', 'Xperia 10 V üçün', 'Digər korpus',
    ],
    Asus: [
      'ROG Phone 8 Pro üçün', 'ROG Phone 8 üçün',
      'Zenfone 11 Ultra üçün', 'Zenfone 10 üçün', 'Digər korpus',
    ],
    LG: [
      'LG Velvet üçün', 'LG Wing üçün', 'LG G8 ThinQ üçün', 'LG V60 ThinQ üçün', 'Digər korpus',
    ],
    Lenovo: [
      'Legion Y700 üçün', 'Lenovo Tab P12 üçün', 'Lenovo Tab P11 üçün', 'Digər korpus',
    ],
    TCL: [
      'TCL 50 Pro 5G üçün', 'TCL 40 SE üçün', 'TCL 30 SE üçün', 'TCL 20 Pro üçün', 'Digər korpus',
    ],
    ZTE: [
      'Axon 50 Ultra üçün', 'Axon 40 Ultra üçün', 'Blade V50 üçün',
      'Nubia Z60 Ultra üçün', 'Nubia Z50 üçün', 'Digər korpus',
    ],
    Infinix: [
      'Note 40 Pro üçün', 'Note 40 üçün', 'Note 30 Pro üçün',
      'Zero 30 üçün', 'Hot 40 üçün', 'Digər korpus',
    ],
    Tecno: [
      'Camon 30 Pro üçün', 'Camon 20 Pro üçün',
      'Pova 6 Pro üçün', 'Spark 20 üçün', 'Digər korpus',
    ],
    Nothing: [
      'Phone (2a) üçün', 'Phone (2) üçün', 'Phone (1) üçün', 'Digər korpus',
    ],
    Meizu: [
      'Meizu 21 Pro üçün', 'Meizu 21 üçün', 'Meizu 20 Pro üçün', 'Digər korpus',
    ],
    HTC: [
      'HTC U23 Pro üçün', 'HTC U23 üçün', 'HTC Desire 22 Pro üçün', 'Digər korpus',
    ],
    Alcatel: [
      'Alcatel 5V üçün', 'Alcatel 3X üçün', 'Alcatel 1S üçün', 'Digər korpus',
    ],
    Spigen: [
      'iPhone 16/15/14 seriyası üçün', 'iPhone 13/12 seriyası üçün',
      'Samsung S24/S23 seriyası üçün', 'Samsung A seriyası üçün',
      'Xiaomi/Redmi üçün', 'Ultra Hybrid', 'Tough Armor', 'Liquid Air',
      'Slim Armor', 'Universal', 'Digər korpus',
    ],
    UAG: [
      'iPhone üçün', 'Samsung üçün', 'Xiaomi üçün',
      'Monarch', 'Pathfinder', 'Plasma', 'Metropolis', 'Civilian', 'Digər korpus',
    ],
    Baseus: [
      'iPhone üçün', 'Samsung üçün', 'Xiaomi üçün',
      'Şəffaf korpus', 'Silikon korpus', 'Magnetic korpus',
      'Rugged korpus', 'Kitab korpus', 'Digər korpus',
    ],
    Nillkin: [
      'Apple üçün', 'Samsung üçün', 'Xiaomi üçün', 'Huawei üçün',
      'Super Frosted Shield', 'CamShield', 'Qin Pro', 'MagSafe korpus', 'Digər korpus',
    ],
    ESR: [
      'iPhone üçün', 'Samsung üçün',
      'MagSafe korpus', 'Şəffaf korpus', 'Rugged korpus',
      'HaloLock', 'Classic Hybrid', 'Digər korpus',
    ],
    OtterBox: [
      'iPhone üçün', 'Samsung üçün', 'Defender', 'Commuter',
      'Symmetry', 'Prefix', 'Digər korpus',
    ],
    Benks: [
      'iPhone üçün', 'Samsung üçün',
      'MagSafe korpus', 'Şəffaf korpus', 'Silikon korpus', 'Digər korpus',
    ],
    Ringke: [
      'iPhone üçün', 'Samsung üçün', 'Fusion', 'Onyx', 'Air',
      'Fusion X', 'Slim', 'Digər korpus',
    ],
    'Digər': ['Digər korpus'],
  },

  Aksesuar: {
    'Qulaqlıq': [
      'AirPods Pro 2', 'AirPods 4', 'AirPods 3', 'AirPods Max',
      'Samsung Galaxy Buds3 Pro', 'Samsung Galaxy Buds3',
      'Samsung Galaxy Buds2 Pro', 'Samsung Galaxy Buds2',
      'Sony WH-1000XM5', 'Sony WH-1000XM4', 'Sony WF-1000XM5',
      'JBL Tune 770NC', 'JBL Tune 760NC', 'JBL Live Pro 2',
      'Xiaomi Buds 4 Pro', 'Xiaomi Buds 4',
      'Huawei FreeBuds 6i', 'Huawei FreeBuds Pro 3',
      'Baseus qulaqlıq', 'Digər model',
    ],
    'Şarj cihazı': [
      'Apple 20W USB-C', 'Apple 30W MagSafe', 'Apple 35W Dual',
      'Samsung 25W Super Fast', 'Samsung 45W',
      'Xiaomi 67W Turbo', 'Xiaomi 120W HyperCharge',
      'Huawei 66W SuperCharge', 'Huawei 88W SuperCharge',
      'Anker 65W GaN', 'Anker 30W Nano', 'Baseus 65W GaN',
      'Belkin 30W', 'Hoco 20W', 'Digər model',
    ],
    'Kabellər': [
      'Lightning kabel', 'USB-C kabel', 'MicroUSB kabel',
      'MagSafe kabel', 'Type-C to Lightning', 'USB-C to USB-C',
      'USB-A to USB-C', 'HDMI kabel', 'Aux kabel',
      '3-in-1 kabel', 'Digər model',
    ],
    'Qoruyucu örtük': [
      'iPhone üçün keys', 'Samsung üçün keys',
      'Xiaomi üçün keys', 'Huawei üçün keys',
      'OPPO üçün keys', 'Vivo üçün keys',
      'Universal keys', 'Flip keys', 'Şüşə keys', 'Silikon keys', 'Digər model',
    ],
    'Ekran qoruyucu': [
      'iPhone tempered glass', 'Samsung tempered glass',
      'Xiaomi tempered glass', 'Huawei tempered glass',
      'Universal ekran qoruyucu', 'Privacy (məxfilik) şüşə',
      'Ceramic film', 'Hydrogel film', 'Digər model',
    ],
    'Power Bank': [
      'Xiaomi Power Bank 10000mAh', 'Xiaomi Power Bank 20000mAh',
      'Anker PowerCore 10000', 'Anker PowerCore 20000', 'Anker MagGo',
      'Samsung Power Bank 10000mAh',
      'Baseus 20000mAh', 'Baseus 30000mAh', 'Baseus Blade 100W',
      'Belkin BoostCharge 10000', 'Digər model',
    ],
    'Simsiz şarj': [
      'Apple MagSafe Charger', 'Samsung Wireless Charger Duo',
      'Xiaomi Wireless 30W', 'Anker MagGo Wireless',
      'Baseus Magnetic Wireless', '15W Qi şarj', 'Digər model',
    ],
    'Smart saat': [
      'Apple Watch Series 10', 'Apple Watch Ultra 2', 'Apple Watch SE 2',
      'Samsung Galaxy Watch7', 'Samsung Galaxy Watch Ultra', 'Samsung Galaxy Watch FE',
      'Xiaomi Watch S3', 'Xiaomi Redmi Watch 5', 'Huawei Watch GT 5',
      'Huawei Watch Fit 3', 'Amazfit GTR 4', 'Digər model',
    ],
    'Dinamik (speaker)': [
      'JBL Go 3', 'JBL Clip 4', 'JBL Flip 6', 'JBL Charge 5',
      'Sony SRS-XB13', 'Sony SRS-XE200', 'Xiaomi Sound Pocket',
      'Anker Soundcore Motion 300', 'Digər model',
    ],
    'Mikrofon': [
      'Boya BY-M1', 'Boya BY-MM1', 'Wireless lavalier mikrofon',
      'Youtuber mikrofonu', 'Digər model',
    ],
    'USB hub / adapter': [
      'USB-C to HDMI adapter', 'USB-C 4-in-1 hub', 'USB-C 7-in-1 hub',
      'OTG adapter', 'Lightning to USB adapter', 'Digər model',
    ],
    'Tripod / Selfie stick': [
      'Telefon tripodu', 'Selfie stick', 'Ring light + tripod',
      'Maqnit telefoni tutacağı', 'Digər model',
    ],
    'Oyun aksesuarı': [
      'Mobil oyun pultu', 'PUBG trigger', 'Telefon soyuducusu',
      'Gaming qulaqlıq', 'Digər model',
    ],
    'Avtomobil aksesuarı': [
      'Telefon maqnit tutacağı', 'Avtomobil şarj cihazı',
      'Avtomobil telefon tutacağı', 'AUX adapter', 'Digər model',
    ],
    'Digər aksesuar': ['Digər model'],
  },

  'Qulaqlıq': {
    'Apple': [
      'AirPods Pro 2', 'AirPods 4', 'AirPods 3', 'AirPods Max (USB-C)', 'AirPods Max', 'AirPods Pro', 'AirPods 2', 'Digər model',
    ],
    'Samsung': [
      'Galaxy Buds3 Pro', 'Galaxy Buds3', 'Galaxy Buds2 Pro', 'Galaxy Buds2',
      'Galaxy Buds FE', 'Galaxy Buds Live', 'Digər model',
    ],
    'Sony': [
      'WH-1000XM5', 'WH-1000XM4', 'WH-CH720N', 'WH-CH520',
      'WF-1000XM5', 'WF-1000XM4', 'LinkBuds S', 'LinkBuds Open', 'Digər model',
    ],
    'JBL': [
      'Tune 770NC', 'Tune 760NC', 'Tune 670NC', 'Tune 520BT',
      'Live Pro 2', 'Live Flex', 'Vibe Beam', 'Free NC+', 'Digər model',
    ],
    'Xiaomi': [
      'Buds 5 Pro', 'Buds 5', 'Buds 4 Pro', 'Buds 4',
      'Redmi Buds 6 Pro', 'Redmi Buds 6', 'Redmi Buds 5 Pro', 'Digər model',
    ],
    'Huawei': [
      'FreeBuds Pro 3', 'FreeBuds Pro 2', 'FreeBuds 6i',
      'FreeBuds 5i', 'FreeBuds SE 2', 'FreeLace Pro 2', 'Digər model',
    ],
    'OPPO': [
      'Enco X3', 'Enco X2', 'Enco Air4 Pro', 'Enco Air3 Pro',
      'Enco Buds3', 'Enco Free3', 'Digər model',
    ],
    'Vivo': [
      'TWS 4', 'TWS 3 Pro', 'TWS 3', 'TWS 2', 'TWS Air Pro', 'Digər model',
    ],
    'Honor': [
      'Earbuds 3 Pro', 'Earbuds X6', 'Earbuds X5', 'Earbuds Open', 'Digər model',
    ],
    'Realme': [
      'Buds Air 6 Pro', 'Buds Air 6', 'Buds Air 5 Pro', 'Buds T310',
      'Buds T110', 'Techlife Buds', 'Digər model',
    ],
    'Nothing': [
      'Nothing Ear (a)', 'Nothing Ear (2)', 'Nothing Ear (1)',
      'Nothing Ear (open)', 'Digər model',
    ],
    'Beats': [
      'Beats Studio Pro', 'Beats Fit Pro', 'Beats Solo 4',
      'Beats Powerbeats Pro', 'Beats Flex', 'Digər model',
    ],
    'Bose': [
      'QuietComfort Ultra', 'QuietComfort 45', 'QuietComfort Earbuds II',
      'SoundSport Free', 'Digər model',
    ],
    'Sennheiser': [
      'Momentum 4', 'Momentum True Wireless 4', 'Accentum Plus',
      'Accentum', 'HD 350BT', 'Digər model',
    ],
    'Marshall': [
      'Major V', 'Major IV', 'Minor IV', 'Emberton II', 'Willen', 'Digər model',
    ],
    'Edifier': [
      'NeoBuds Pro 2', 'NeoBuds Pro', 'W820NB Plus', 'W240TN',
      'TWS1 Pro 2', 'Digər model',
    ],
    'Baseus': [
      'Bowie EZ10', 'Bowie MA10', 'Bowie WM02',
      'Encok W04', 'Encok H04', 'Bowie 30 Max', 'Digər model',
    ],
    'Soundcore': [
      'Liberty 4 NC', 'Liberty 4 Pro', 'Space One', 'Space A40',
      'Life Q30', 'P20i', 'Digər model',
    ],
    'QCY': [
      'QCY T13', 'QCY T13 ANC', 'QCY HT05', 'QCY MeloBuds Pro',
      'QCY Crossky Link', 'Digər model',
    ],
    'Lenovo': [
      'Lenovo LP40 Pro', 'Lenovo XT90', 'Lenovo XT80',
      'Lenovo Thinkplus GM2 Pro', 'Digər model',
    ],
    'Anker': [
      'Anker Soundcore Life P3', 'Anker Soundcore Life Q35',
      'Anker Soundcore Sleep A20', 'Digər model',
    ],
    'Digər': ['Digər model'],
  },

  },

  cities: ["Bakı","Xırdalan","Sumqayıt","Gəncə","Mingəçevir","Naxçıvan","Şəki","Şirvan","Lənkəran","Abşeron","Ağcabədi","Ağdam","Ağdaş","Ağstafa","Ağsu","Astara","Balakən","Beyləqan","Bərdə","Biləsuvar","Cəbrayıl","Cəlilabad","Daşkəsən","Füzuli","Gədəbəy","Goranboy","Göyçay","Göygöl","Hacıqabul","İmişli","İsmayıllı","Kəlbəcər","Kürdəmir","Laçın","Lerik","Masallı","Naftalan","Neftçala","Oğuz","Qəbələ","Qax","Qazax","Quba","Qubadlı","Qusar","Saatlı","Sabirabad","Salyan","Səməndən","Şamaxı","Şəmkir","Şuşa","Tərtər","Ucar","Yardımlı","Yevlax","Zaqatala","Zərdab","Digər"]
};
