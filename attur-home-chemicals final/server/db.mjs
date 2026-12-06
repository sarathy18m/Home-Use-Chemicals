import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'store.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS store_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    brandNameEn TEXT NOT NULL,
    brandNameTa TEXT NOT NULL,
    whatsappNumber TEXT NOT NULL,
    pickupAddressEn TEXT NOT NULL,
    pickupAddressTa TEXT NOT NULL,
    noShopNoticeEn TEXT NOT NULL,
    noShopNoticeTa TEXT NOT NULL,
    mapQuery TEXT NOT NULL,
    deliveryZonesJson TEXT NOT NULL,
    adminPin TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    nameEn TEXT NOT NULL,
    nameTa TEXT NOT NULL,
    categoryEn TEXT NOT NULL,
    categoryTa TEXT NOT NULL,
    descriptionEn TEXT NOT NULL,
    descriptionTa TEXT NOT NULL,
    usageEn TEXT NOT NULL,
    usageTa TEXT NOT NULL,
    safetyNoteEn TEXT NOT NULL,
    safetyNoteTa TEXT NOT NULL,
    image TEXT NOT NULL,
    stockStatus TEXT NOT NULL CHECK (stockStatus IN ('in_stock', 'low_stock', 'out_of_stock')),
    deliveryDaysInStock TEXT NOT NULL,
    deliveryDaysLowStock TEXT NOT NULL,
    variantsJson TEXT NOT NULL,
    isFeatured INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ratings (
    id TEXT PRIMARY KEY,
    productId TEXT NOT NULL,
    customerName TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    customerName TEXT NOT NULL,
    phone TEXT NOT NULL,
    productId TEXT,
    rating INTEGER,
    message TEXT NOT NULL,
    isRead INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderCode TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    deliveryZoneId TEXT NOT NULL,
    deliveryZoneLabel TEXT NOT NULL,
    customerAddress TEXT NOT NULL,
    notes TEXT NOT NULL,
    itemsJson TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    deliveryFee INTEGER NOT NULL,
    totalAmount INTEGER NOT NULL,
    stockDecision TEXT NOT NULL,
    estimatedDeliveryEn TEXT NOT NULL,
    estimatedDeliveryTa TEXT NOT NULL,
    whatsappUrl TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    isLoggedIn INTEGER NOT NULL DEFAULT 1,
    sessionToken TEXT,
    lastLoginAt TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
`);

// Safe migration: add userId column to orders if missing
const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
if (!orderCols.includes('userId')) {
  db.exec('ALTER TABLE orders ADD COLUMN userId TEXT');
}

const DEFAULT_DELIVERY_ZONES = [
  {
    id: 'home-pickup',
    nameEn: 'Home Pickup (Attur Home Location — No Shop)',
    nameTa: 'வீட்டில் நேரில் வாங்குதல் (ஆத்தூர் வீட்டு முகவரி — கடை இல்லை)',
    fee: 0,
    etaInStockEn: 'Ready today (Pickup at home address)',
    etaInStockTa: 'இன்றே தயாராகும் (வீட்டு முகவரியில் நேரில் பெறலாம்)',
    etaLowStockEn: 'Ready in 1–2 days (Fresh batch)',
    etaLowStockTa: '1–2 நாட்களில் தயாராகும் (புதிய தயாரிப்பு)',
  },
  {
    id: 'attur-bus-stand',
    nameEn: 'Attur Bus Stand Area',
    nameTa: 'ஆத்தூர் பேருந்து நிலையம் பகுதி',
    fee: 20,
    etaInStockEn: 'Within 1–2 days',
    etaInStockTa: '1–2 நாட்களுக்குள் டெலிவரி',
    etaLowStockEn: 'Within 3–4 days (Based on stock preparation)',
    etaLowStockTa: '3–4 நாட்களுக்குள் டெலிவரி (தயாரிப்பு பொறுத்து)',
  },
  {
    id: 'rasipuram-kootroad',
    nameEn: 'Attur to Rasipuram Kootroad',
    nameTa: 'ஆத்தூர் - ராசிபுரம் கூட்ரோடு வழித்தடம்',
    fee: 30,
    etaInStockEn: 'Within 1–2 days',
    etaInStockTa: '1–2 நாட்களுக்குள் டெலிவரி',
    etaLowStockEn: 'Within 3–4 days (Based on stock preparation)',
    etaLowStockTa: '3–4 நாட்களுக்குள் டெலிவரி (தயாரிப்பு பொறுத்து)',
  },
  {
    id: 'attur-other',
    nameEn: 'Other Places in Attur Town & Surroundings',
    nameTa: 'ஆத்தூர் நகரம் மற்றும் சுற்றியுள்ள மற்ற பகுதிகள்',
    fee: 30,
    etaInStockEn: 'Within 2–3 days',
    etaInStockTa: '2–3 நாட்களுக்குள் டெலிவரி',
    etaLowStockEn: 'Within 4–5 days (Based on stock preparation)',
    etaLowStockTa: '4–5 நாட்களுக்குள் டெலிவரி (தயாரிப்பு பொறுத்து)',
  },
];

const settingsCount = db.prepare('SELECT COUNT(*) AS cnt FROM store_settings').get().cnt;
if (settingsCount === 0) {
  db.prepare(`
    INSERT INTO store_settings (
      id, brandNameEn, brandNameTa, whatsappNumber,
      pickupAddressEn, pickupAddressTa, noShopNoticeEn, noShopNoticeTa,
      mapQuery, deliveryZonesJson, adminPin
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    'Attur Home Care Chemicals',
    'ஆத்தூர் ஹோம் கேர் கெமிக்கல்ஸ்',
    '919876543210',
    'Home-Based Supply (Update your Door No & Street in Owner Panel), Near Attur Bus Stand, Attur, Salem - 636102',
    'வீட்டிலிருந்தே விற்பனை (உரிமையாளர் பகுதியில் வீட்டு எண் & தெருவை மாற்றவும்), ஆத்தூர் பேருந்து நிலையம் அருகில், ஆத்தூர், சேலம் - 636102',
    'We do not have a separate retail shop. Customers can come directly to our home location in Attur to buy, or order for delivery to Attur Bus Stand, Rasipuram Kootroad & other places in Attur.',
    'எங்களுக்கு தனி கடை கிடையாது. வாடிக்கையாளர்கள் ஆத்தூரில் உள்ள எங்கள் வீட்டு முகவரிக்கு நேரில் வந்து வாங்கலாம், அல்லது ஆத்தூர் பேருந்து நிலையம், ராசிபுரம் கூட்ரோடு மற்றும் ஆத்தூர் பகுதிகளுக்கு டெலிவரி ஆர்டர் செய்யலாம்.',
    'Attur Bus Stand, Salem, Tamil Nadu 636102',
    JSON.stringify(DEFAULT_DELIVERY_ZONES),
    '1234',
  );
}

const SEED_PRODUCTS = [
  {
    id: 'chem-phenoil',
    nameEn: 'Phenoil',
    nameTa: 'பினாயில்',
    categoryEn: 'Floor & Disinfectant',
    categoryTa: 'தரை மற்றும் கிருமிநாசினி',
    descriptionEn:
      'Thick milky-white home disinfectant phenoil for daily floor mopping. Removes germs and foul odor with lasting freshness.',
    descriptionTa:
      'வீட்டுத் தரைகளை சுத்தப்படுத்தும் அடர்த்தியான வெள்ளை பினாயில். கிருமிகளை அழித்து நீண்ட நேர நறுமணம் தரும்.',
    usageEn: 'Mix 20ml–30ml in half a bucket (5L) of water for floor mopping.',
    usageTa: 'அரை வாளி (5 லிட்டர்) தண்ணீரில் 20–30 மி.லி கலந்து தரை துடைக்கவும்.',
    safetyNoteEn: 'Keep out of reach of children. External cleaning use only.',
    safetyNoteTa: 'குழந்தைகள் கைக்கு எட்டாத இடத்தில் வைக்கவும். வெளிப்புற சுத்தத்திற்கு மட்டும்.',
    image: '/images/chem-phenoil.svg',
    stockStatus: 'in_stock',
    deliveryDaysInStock: '1–2 days',
    deliveryDaysLowStock: '3–4 days',
    isFeatured: 1,
    variants: [
      { id: 'phen-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 40 },
    ],
  },
  {
    id: 'chem-soap-oil',
    nameEn: 'Soap Oil',
    nameTa: 'சோப் ஆயில்',
    categoryEn: 'Soap Oil & Wash',
    categoryTa: 'சோப் ஆயில் & கழுவல்',
    descriptionEn:
      'Concentrated rich-foaming soap oil ideal for vessel washing, kitchen counters, floor grease removal, and stain cleaning.',
    descriptionTa:
      'அதிக நுரை தரும் அடர் சோப் ஆயில். பாத்திரம் கழுவ, சமையலறை மற்றும் எண்ணெய் கறைகளை நீக்க சிறந்தது.',
    usageEn: 'Dilute 1 part soap oil with 3 parts water for regular vessel and surface wash.',
    usageTa: '1 பங்கு சோப் ஆயிலுடன் 3 பங்கு தண்ணீர் கலந்து பயன்படுத்தவும்.',
    safetyNoteEn: 'Rinse utensils thoroughly with clean water after washing.',
    safetyNoteTa: 'கழுவிய பின் பாத்திரங்களை சுத்தமான தண்ணீரில் நன்கு அலசவும்.',
    image: '/images/chem-soap-oil.svg',
    stockStatus: 'in_stock',
    deliveryDaysInStock: '1–2 days',
    deliveryDaysLowStock: '3–4 days',
    isFeatured: 1,
    variants: [
      { id: 'soap-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 35 },
    ],
  },
  {
    id: 'chem-acid',
    nameEn: 'Acid',
    nameTa: 'ஆசிட்',
    categoryEn: 'Toilet & Tile Care',
    categoryTa: 'கழிவறை & டைல்ஸ் சுத்தம்',
    descriptionEn:
      'Strong cleaning acid for removing stubborn hard-water stains, yellow marks, and mineral deposits from bathrooms and tiles.',
    descriptionTa:
      'கழிவறை மற்றும் டைல்ஸ்களில் உள்ள கடின உப்பு கறை மற்றும் மஞ்சள் கறைகளை உடனே நீக்கும் ஆசிட்.',
    usageEn: 'Pour gently on stains, wait 5 minutes, scrub with brush, and flush with plenty of water.',
    usageTa: 'கறை உள்ள இடத்தில் ஊற்றி 5 நிமிடம் கழித்து பிரஷ் கொண்டு தேய்த்து அதிக தண்ணீரில் கழுவவும்.',
    safetyNoteEn: 'WARNING: Wear gloves/slippers. NEVER mix with bleaching powder or bleaching water!',
    safetyNoteTa: 'எச்சரிக்கை: கையுறை அணியவும். பிளீச்சிங் பவுடர் அல்லது பிளீச்சிங் வாட்டருடன் ஒருபோதும் கலக்காதீர்கள்!',
    image: '/images/chem-acid.svg',
    stockStatus: 'in_stock',
    deliveryDaysInStock: '1–2 days',
    deliveryDaysLowStock: '3–4 days',
    isFeatured: 1,
    variants: [
      { id: 'acid-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 60, stockCount: 30 },
    ],
  },
  {
    id: 'chem-bleaching-powder',
    nameEn: 'Bleaching Powder',
    nameTa: 'பிளீச்சிங் பவுடர்',
    categoryEn: 'Bleaching & Sanitizing',
    categoryTa: 'பிளீச்சிங் & கிருமி நீக்கி',
    descriptionEn:
      'Fresh high-strength bleaching powder (0.5 kg packet) for drains, outdoor sanitizing, water sumps, and moss removal.',
    descriptionTa:
      'கழிவுநீர் கால்வாய், தண்ணீர் தொட்டி, பாத்ரூம் மற்றும் பாசி நீக்கத்திற்கு ஏற்ற 0.5 கிலோ பிளீச்சிங் பவுடர் பாக்கெட்.',
    usageEn: 'Dissolve 1–2 spoons in a bucket of water for outdoor and drain sanitizing.',
    usageTa: 'ஒரு வாளி தண்ணீரில் 1–2 ஸ்பூன் கலந்து கால்வாய் மற்றும் வெளிப்புறம் சுத்தப்படுத்தவும்.',
    safetyNoteEn: 'Store airtight in a dry place. NEVER mix with cleaning acid.',
    safetyNoteTa: 'காற்று புகாதவாறு உலர்ந்த இடத்தில் வைக்கவும். ஆசிட் உடன் கலக்க வேண்டாம்.',
    image: '/images/chem-bleaching.svg',
    stockStatus: 'in_stock',
    deliveryDaysInStock: '1–2 days',
    deliveryDaysLowStock: '3–4 days',
    isFeatured: 1,
    variants: [
      { id: 'blch-pwd-500g', labelEn: '1 Packet (0.5 kg)', labelTa: '1 பாக்கெட் (0.5 கிலோ)', volumeMl: 500, price: 30, stockCount: 45 },
    ],
  },
  {
    id: 'chem-bleaching-water',
    nameEn: 'Bleaching Water',
    nameTa: 'பிளீச்சிங் வாட்டர்',
    categoryEn: 'Bleaching & Sanitizing',
    categoryTa: 'பிளீச்சிங் & கிருமி நீக்கி',
    descriptionEn:
      'Liquid bleaching water (1 Litre) for brightening white clothes, bathroom disinfection, and deep stain removal.',
    descriptionTa:
      'வெள்ளைத் துணிகளை வெண்மையாக்கவும், பாத்ரூம் கிருமி நீக்கம் மற்றும் கறை நீக்கத்திற்கும் பயன்படும் பிளீச்சிங் வாட்டர்.',
    usageEn: 'Dilute 25ml–40ml in half a bucket of water for soaking whites or bathroom sanitizing.',
    usageTa: 'அரை வாளி தண்ணீரில் 25–40 மி.லி கலந்து வெள்ளைத் துணி ஊறவைக்க அல்லது பாத்ரூம் சுத்தம் செய்ய பயன்படுத்தவும்.',
    safetyNoteEn: 'Do not use on colored clothes. NEVER mix with cleaning acid.',
    safetyNoteTa: 'வண்ணத் துணிகளில் ஊற்ற வேண்டாம். ஆசிட் உடன் ஒருபோதும் கலக்க வேண்டாம்.',
    image: '/images/chem-bleaching-water.svg',
    stockStatus: 'in_stock',
    deliveryDaysInStock: '1–2 days',
    deliveryDaysLowStock: '3–4 days',
    isFeatured: 1,
    variants: [
      { id: 'blch-wat-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 30 },
    ],
  },
];

const productCount = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
if (productCount === 0) {
  const now = new Date().toISOString();
  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, nameEn, nameTa, categoryEn, categoryTa,
      descriptionEn, descriptionTa, usageEn, usageTa, safetyNoteEn, safetyNoteTa,
      image, stockStatus, deliveryDaysInStock, deliveryDaysLowStock,
      variantsJson, isFeatured, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertRating = db.prepare(`
    INSERT INTO ratings (id, productId, customerName, rating, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `);

  const seedRatings = [
    ['r1', 'chem-phenoil', 'Karthik S.', 5],
    ['r2', 'chem-phenoil', 'Meena R.', 5],
    ['r3', 'chem-soap-oil', 'Priya V.', 5],
    ['r4', 'chem-soap-oil', 'Aravind M.', 4],
    ['r5', 'chem-acid', 'Lakshmi N.', 5],
    ['r6', 'chem-bleaching-powder', 'Murugan D.', 5],
    ['r7', 'chem-bleaching-water', 'Divya K.', 5],
  ];

  for (const p of SEED_PRODUCTS) {
    insertProduct.run(
      p.id,
      p.nameEn,
      p.nameTa,
      p.categoryEn,
      p.categoryTa,
      p.descriptionEn,
      p.descriptionTa,
      p.usageEn,
      p.usageTa,
      p.safetyNoteEn,
      p.safetyNoteTa,
      p.image,
      p.stockStatus,
      p.deliveryDaysInStock,
      p.deliveryDaysLowStock,
      JSON.stringify(p.variants),
      p.isFeatured,
      now,
      now,
    );
  }

  for (const [id, productId, customerName, rating] of seedRatings) {
    insertRating.run(id, productId, customerName, rating, now);
  }
}

export function getStoreSettings(includePin = false) {
  const row = db.prepare('SELECT * FROM store_settings WHERE id = 1').get();
  const base = {
    brandNameEn: row.brandNameEn,
    brandNameTa: row.brandNameTa,
    whatsappNumber: row.whatsappNumber,
    pickupAddressEn: row.pickupAddressEn,
    pickupAddressTa: row.pickupAddressTa,
    noShopNoticeEn: row.noShopNoticeEn,
    noShopNoticeTa: row.noShopNoticeTa,
    mapQuery: row.mapQuery,
    deliveryZones: JSON.parse(row.deliveryZonesJson),
  };
  return includePin ? { ...base, adminPin: row.adminPin } : base;
}

export function getAllProductsWithRatings() {
  const rows = db.prepare('SELECT * FROM products ORDER BY isFeatured DESC, createdAt ASC').all();
  const ratingRows = db
    .prepare(
      'SELECT productId, AVG(rating) AS avgRating, COUNT(*) AS ratingCount FROM ratings GROUP BY productId',
    )
    .all();

  const ratingMap = new Map();
  for (const r of ratingRows) {
    ratingMap.set(r.productId, {
      averageRating: Number(Number(r.avgRating).toFixed(1)),
      ratingCount: Number(r.ratingCount),
    });
  }

  return rows.map((row) => {
    const ratingInfo = ratingMap.get(row.id) ?? { averageRating: 4.8, ratingCount: 0 };
    return {
      id: row.id,
      nameEn: row.nameEn,
      nameTa: row.nameTa,
      categoryEn: row.categoryEn,
      categoryTa: row.categoryTa,
      descriptionEn: row.descriptionEn,
      descriptionTa: row.descriptionTa,
      usageEn: row.usageEn,
      usageTa: row.usageTa,
      safetyNoteEn: row.safetyNoteEn,
      safetyNoteTa: row.safetyNoteTa,
      image: row.image,
      stockStatus: row.stockStatus,
      deliveryDaysInStock: row.deliveryDaysInStock,
      deliveryDaysLowStock: row.deliveryDaysLowStock,
      variants: JSON.parse(row.variantsJson),
      isFeatured: Boolean(row.isFeatured),
      averageRating: ratingInfo.averageRating,
      ratingCount: ratingInfo.ratingCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });
}
