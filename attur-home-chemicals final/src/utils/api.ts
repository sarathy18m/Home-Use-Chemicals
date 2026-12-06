import {
  AdminOrderItem,
  AdminUsersSummary,
  AppUser,
  OrderConfirmation,
  PrivateFeedbackItem,
  Product,
  StoreSettings,
} from '../types';

const LS_KEYS = {
  settings: 'ahc_store_settings_v1',
  products: 'ahc_products_v1',
  feedback: 'ahc_feedback_v1',
  orders: 'ahc_orders_v1',
  pin: 'ahc_admin_pin_v1',
  users: 'ahc_users_v1',
  sessionToken: 'ahc_session_token_v1',
};

const DEFAULT_SETTINGS: StoreSettings = {
  brandNameEn: 'Attur Home Care Chemicals',
  brandNameTa: 'ஆத்தூர் ஹோம் கேர் கெமிக்கல்ஸ்',
  whatsappNumber: '919876543210',
  pickupAddressEn:
    'Home-Based Supply (Update your Door No & Street in Owner Panel), Near Attur Bus Stand, Attur, Salem - 636102',
  pickupAddressTa:
    'வீட்டிலிருந்தே விற்பனை (உரிமையாளர் பகுதியில் வீட்டு எண் & தெருவை மாற்றவும்), ஆத்தூர் பேருந்து நிலையம் அருகில், ஆத்தூர், சேலம் - 636102',
  noShopNoticeEn:
    'We do not have a separate retail shop. Customers can come directly to our home location in Attur to buy, or order for delivery to Attur Bus Stand, Rasipuram Kootroad & other places in Attur.',
  noShopNoticeTa:
    'எங்களுக்கு தனி கடை கிடையாது. வாடிக்கையாளர்கள் ஆத்தூரில் உள்ள எங்கள் வீட்டு முகவரிக்கு நேரில் வந்து வாங்கலாம், அல்லது ஆத்தூர் பேருந்து நிலையம், ராசிபுரம் கூட்ரோடு மற்றும் ஆத்தூர் பகுதிகளுக்கு டெலிவரி ஆர்டர் செய்யலாம்.',
  mapQuery: 'Attur Bus Stand, Salem, Tamil Nadu 636102',
  deliveryZones: [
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
  ],
};

const DEFAULT_PRODUCTS: Product[] = [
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
    variants: [
      { id: 'phen-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 40 },
    ],
    isFeatured: true,
    averageRating: 5.0,
    ratingCount: 1,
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
    variants: [
      { id: 'soap-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 35 },
    ],
    isFeatured: true,
    averageRating: 5.0,
    ratingCount: 1,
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
    variants: [
      { id: 'acid-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 60, stockCount: 30 },
    ],
    isFeatured: true,
    averageRating: 5.0,
    ratingCount: 1,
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
    variants: [
      { id: 'blch-pwd-500g', labelEn: '1 Packet (0.5 kg)', labelTa: '1 பாக்கெட் (0.5 கிலோ)', volumeMl: 500, price: 30, stockCount: 45 },
    ],
    isFeatured: true,
    averageRating: 5.0,
    ratingCount: 1,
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
    variants: [
      { id: 'blch-wat-1l', labelEn: '1 Litre', labelTa: '1 லிட்டர்', volumeMl: 1000, price: 50, stockCount: 30 },
    ],
    isFeatured: true,
    averageRating: 5.0,
    ratingCount: 1,
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function isFileOrStaticProtocol(): boolean {
  return window.location.protocol === 'file:';
}

async function tryApi<T>(url: string, options?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; status?: number; error?: string }> {
  if (isFileOrStaticProtocol()) {
    return { ok: false };
  }
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error || 'Request failed' };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false };
  }
}

export async function apiGetStore(): Promise<StoreSettings> {
  const api = await tryApi<StoreSettings>('/api/store');
  if (api.ok) return api.data;
  const saved = readLocal<StoreSettings>(LS_KEYS.settings, DEFAULT_SETTINGS);
  writeLocal(LS_KEYS.settings, saved);
  return saved;
}

export async function apiGetProducts(): Promise<Product[]> {
  const api = await tryApi<Product[]>('/api/products');
  if (api.ok) return api.data;
  const saved = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  writeLocal(LS_KEYS.products, saved);
  return saved;
}

export async function apiRateProduct(productId: string, rating: number): Promise<Product | null> {
  const api = await tryApi<Product>(`/api/products/${productId}/rate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating }),
  });
  if (api.ok) return api.data;

  const products = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  let updated: Product | null = null;
  const next = products.map((p) => {
    if (p.id !== productId) return p;
    const totalScore = p.averageRating * p.ratingCount + rating;
    const newCount = p.ratingCount + 1;
    updated = {
      ...p,
      ratingCount: newCount,
      averageRating: Number((totalScore / newCount).toFixed(1)),
    };
    return updated;
  });
  writeLocal(LS_KEYS.products, next);
  return updated;
}

export async function apiSubmitFeedback(payload: {
  customerName: string;
  phone: string;
  productId: string | null;
  rating: number;
  message: string;
}): Promise<{ messageEn: string; messageTa: string }> {
  const api = await tryApi<{ messageEn: string; messageTa: string }>('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (api.ok) return api.data;
  if (api.error) throw new Error(api.error);

  const list = readLocal<PrivateFeedbackItem[]>(LS_KEYS.feedback, []);
  list.unshift({
    id: `fb-${Date.now()}`,
    customerName: payload.customerName,
    phone: payload.phone,
    productId: payload.productId,
    rating: payload.rating,
    message: payload.message,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  writeLocal(LS_KEYS.feedback, list);
  if (payload.productId && payload.rating) {
    await apiRateProduct(payload.productId, payload.rating);
  }
  return {
    messageEn: 'Your private feedback has been sent directly to the owner.',
    messageTa: 'உங்கள் தனிப்பட்ட கருத்து உரிமையாளருக்கு மட்டுமே அனுப்பப்பட்டது.',
  };
}

export async function apiPlaceOrder(payload: {
  customerName: string;
  customerPhone: string;
  deliveryZoneId: string;
  customerAddress: string;
  notes: string;
  items: { productId: string; variantId: string; quantity: number }[];
}): Promise<OrderConfirmation> {
  const token = getSavedSessionToken();
  const api = await tryApi<OrderConfirmation>('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-session-token': token } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (api.ok) return api.data;
  if (api.error) throw new Error(api.error);

  const settings = await apiGetStore();
  const products = await apiGetProducts();
  const zone = settings.deliveryZones.find((z) => z.id === payload.deliveryZoneId);
  if (!zone) throw new Error('Delivery zone not found');

  let subtotal = 0;
  let requiresBatchPrep = false;
  const verifiedItems: OrderConfirmation['items'] = [];

  for (const reqItem of payload.items) {
    const prod = products.find((p) => p.id === reqItem.productId);
    const variant = prod?.variants.find((v) => v.id === reqItem.variantId);
    if (!prod || !variant) throw new Error('Item not found');
    if (prod.stockStatus === 'out_of_stock' || variant.stockCount <= 0) {
      throw new Error(`${prod.nameEn} is currently out of stock.`);
    }
    if (prod.stockStatus === 'low_stock' || reqItem.quantity > variant.stockCount) {
      requiresBatchPrep = true;
    }
    subtotal += variant.price * reqItem.quantity;
    verifiedItems.push({
      productId: prod.id,
      nameEn: prod.nameEn,
      nameTa: prod.nameTa,
      variantId: variant.id,
      labelEn: variant.labelEn,
      labelTa: variant.labelTa,
      unitPrice: variant.price,
      quantity: reqItem.quantity,
      lineTotal: variant.price * reqItem.quantity,
    });
  }

  const nextProducts = products.map((p) => {
    const bought = verifiedItems.filter((i) => i.productId === p.id);
    if (bought.length === 0) return p;
    const nextVariants = p.variants.map((v) => {
      const m = bought.find((b) => b.variantId === v.id);
      return m ? { ...v, stockCount: Math.max(0, v.stockCount - m.quantity) } : v;
    });
    const total = nextVariants.reduce((s, v) => s + v.stockCount, 0);
    return {
      ...p,
      variants: nextVariants,
      stockStatus:
        total === 0 ? ('out_of_stock' as const) : total <= 8 ? ('low_stock' as const) : p.stockStatus,
    };
  });
  writeLocal(LS_KEYS.products, nextProducts);

  const deliveryFee = zone.fee;
  const totalAmount = subtotal + deliveryFee;
  const stockDecision = requiresBatchPrep ? 'batch_preparation' : 'ready_dispatch';
  const estimatedDeliveryEn = requiresBatchPrep ? zone.etaLowStockEn : zone.etaInStockEn;
  const estimatedDeliveryTa = requiresBatchPrep ? zone.etaLowStockTa : zone.etaInStockTa;
  const orderCode = `ATH-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanWaNumber = settings.whatsappNumber.replace(/[^\d]/g, '');

  const lines = [
    `*NEW ORDER — ${settings.brandNameEn}*`,
    `Order ID: ${orderCode}`,
    `Customer: ${payload.customerName}`,
    `Phone: ${payload.customerPhone}`,
    `Delivery/Pickup: ${zone.nameEn}`,
    payload.customerAddress ? `Address/Landmark: ${payload.customerAddress}` : null,
    '',
    '*Items:*',
    ...verifiedItems.map((i) => `• ${i.nameEn} (${i.labelEn}) x ${i.quantity} = ₹${i.lineTotal}`),
    '',
    `Subtotal: ₹${subtotal}`,
    `Delivery Fee: ${deliveryFee === 0 ? 'FREE (Home Pickup)' : `₹${deliveryFee}`}`,
    `*Total Amount: ₹${totalAmount}*`,
    `Stock ETA: ${estimatedDeliveryEn}`,
    payload.notes ? `Note: ${payload.notes}` : null,
  ].filter(Boolean);

  const whatsappUrl = `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  const createdAt = new Date().toISOString();

  const orders = readLocal<AdminOrderItem[]>(LS_KEYS.orders, []);
  orders.unshift({
    id: `ord-${Date.now()}`,
    orderCode,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    deliveryZoneId: zone.id,
    deliveryZoneLabel: zone.nameEn,
    customerAddress: payload.customerAddress,
    notes: payload.notes,
    items: verifiedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    stockDecision,
    estimatedDeliveryEn,
    estimatedDeliveryTa,
    whatsappUrl,
    status: 'new',
    createdAt,
  });
  writeLocal(LS_KEYS.orders, orders);

  return {
    orderCode,
    customerName: payload.customerName,
    deliveryZone: zone,
    items: verifiedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    stockDecision,
    estimatedDeliveryEn,
    estimatedDeliveryTa,
    whatsappUrl,
    createdAt,
  };
}

export async function apiAdminVerify(pin: string): Promise<boolean> {
  const api = await tryApi<{ ok: boolean }>('/api/admin/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  if (api.ok) return true;
  if (api.status === 401) return false;
  const savedPin = readLocal<string>(LS_KEYS.pin, '1234');
  return pin === savedPin;
}

export async function apiAdminGetFeedback(pin: string): Promise<PrivateFeedbackItem[]> {
  const api = await tryApi<PrivateFeedbackItem[]>('/api/admin/feedback', {
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return api.data;
  return readLocal<PrivateFeedbackItem[]>(LS_KEYS.feedback, []);
}

export async function apiAdminMarkFeedbackRead(pin: string, id: string) {
  const api = await tryApi('/api/admin/feedback/' + id + '/read', {
    method: 'PATCH',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return;
  const list = readLocal<PrivateFeedbackItem[]>(LS_KEYS.feedback, []);
  writeLocal(
    LS_KEYS.feedback,
    list.map((f) => (f.id === id ? { ...f, isRead: true } : f)),
  );
}

export async function apiAdminDeleteFeedback(pin: string, id: string) {
  const api = await tryApi('/api/admin/feedback/' + id, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return;
  const list = readLocal<PrivateFeedbackItem[]>(LS_KEYS.feedback, []);
  writeLocal(
    LS_KEYS.feedback,
    list.filter((f) => f.id !== id),
  );
}

export async function apiAdminGetOrders(pin: string): Promise<AdminOrderItem[]> {
  const api = await tryApi<AdminOrderItem[]>('/api/admin/orders', {
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return api.data;
  return readLocal<AdminOrderItem[]>(LS_KEYS.orders, []);
}

export async function apiAdminUpdateOrderStatus(
  pin: string,
  id: string,
  status: AdminOrderItem['status'],
) {
  const api = await tryApi(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify({ status }),
  });
  if (api.ok) return;
  const list = readLocal<AdminOrderItem[]>(LS_KEYS.orders, []);
  writeLocal(
    LS_KEYS.orders,
    list.map((o) => (o.id === id ? { ...o, status } : o)),
  );
}

export async function apiAdminDeleteOrder(pin: string, id: string) {
  const api = await tryApi(`/api/admin/orders/${id}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return;
  const list = readLocal<AdminOrderItem[]>(LS_KEYS.orders, []);
  writeLocal(
    LS_KEYS.orders,
    list.filter((o) => o.id !== id),
  );
}

export async function apiAdminSaveProduct(
  pin: string,
  product: Partial<Product>,
  isNew: boolean,
): Promise<boolean> {
  const url = isNew ? '/api/admin/products' : `/api/admin/products/${product.id}`;
  const method = isNew ? 'POST' : 'PUT';
  const api = await tryApi<Product>(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify(product),
  });
  if (api.ok) return true;
  if (api.status) return false;

  const list = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  if (isNew) {
    list.push({
      ...(product as Product),
      id: `chem-${Date.now()}`,
      averageRating: 5,
      ratingCount: 0,
    });
  } else {
    const idx = list.findIndex((p) => p.id === product.id);
    if (idx > -1) list[idx] = { ...list[idx], ...product };
  }
  writeLocal(LS_KEYS.products, list);
  return true;
}

export async function apiAdminDeleteProduct(pin: string, id: string): Promise<boolean> {
  const api = await tryApi(`/api/admin/products/${id}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return true;
  if (api.status) return false;
  const list = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  writeLocal(
    LS_KEYS.products,
    list.filter((p) => p.id !== id),
  );
  return true;
}

export async function apiAdminSaveSettings(
  pin: string,
  settings: StoreSettings & { newPin?: string },
): Promise<StoreSettings> {
  const api = await tryApi<StoreSettings>('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify(settings),
  });
  if (api.ok) return api.data;

  const { newPin, ...cleanSettings } = settings;
  writeLocal(LS_KEYS.settings, cleanSettings);
  if (newPin && newPin.trim().length >= 4) {
    writeLocal(LS_KEYS.pin, newPin.trim());
  }
  return cleanSettings;
}

// ================= CUSTOMER AUTH + OWNER USER TRACKING =================

interface LocalUserRecord extends AppUser {
  password: string;
  sessionToken: string | null;
}

export function getSavedSessionToken(): string {
  try {
    return window.localStorage.getItem(LS_KEYS.sessionToken) || '';
  } catch {
    return '';
  }
}

function setSavedSessionToken(token: string) {
  try {
    if (token) {
      window.localStorage.setItem(LS_KEYS.sessionToken, token);
    } else {
      window.localStorage.removeItem(LS_KEYS.sessionToken);
    }
  } catch {
    // Ignore
  }
}

export async function apiRegisterUser(payload: {
  name: string;
  phone: string;
  password: string;
}): Promise<AppUser> {
  const api = await tryApi<{ sessionToken: string; user: AppUser }>('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (api.ok) {
    setSavedSessionToken(api.data.sessionToken);
    return api.data.user;
  }
  if (api.error) throw new Error(api.error);

  const cleanPhone = payload.phone.replace(/[^\d+]/g, '');
  if (!payload.name.trim() || cleanPhone.length < 10 || payload.password.length < 4) {
    throw new Error('Please enter your name, 10-digit mobile number, and password (min 4 characters).');
  }

  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
  if (users.some((u) => u.phone === cleanPhone)) {
    throw new Error('This mobile number is already registered. Please Login instead.');
  }

  const now = new Date().toISOString();
  const token = `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const newUser: LocalUserRecord = {
    id: `usr-${Date.now()}`,
    name: payload.name.trim(),
    phone: cleanPhone,
    password: payload.password,
    isLoggedIn: true,
    sessionToken: token,
    lastLoginAt: now,
    createdAt: now,
  };
  users.unshift(newUser);
  writeLocal(LS_KEYS.users, users);
  setSavedSessionToken(token);
  const { password: _p, sessionToken: _s, ...publicUser } = newUser;
  return publicUser;
}

export async function apiLoginUser(payload: {
  phone: string;
  password: string;
}): Promise<AppUser> {
  const api = await tryApi<{ sessionToken: string; user: AppUser }>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (api.ok) {
    setSavedSessionToken(api.data.sessionToken);
    return api.data.user;
  }
  if (api.error) throw new Error(api.error);

  const cleanPhone = payload.phone.replace(/[^\d+]/g, '');
  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
  const idx = users.findIndex((u) => u.phone === cleanPhone && u.password === payload.password);
  if (idx === -1) {
    throw new Error('Invalid mobile number or password.');
  }

  const now = new Date().toISOString();
  const token = `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  users[idx] = { ...users[idx], isLoggedIn: true, sessionToken: token, lastLoginAt: now };
  writeLocal(LS_KEYS.users, users);
  setSavedSessionToken(token);
  const { password: _p, sessionToken: _s, ...publicUser } = users[idx];
  return publicUser;
}

export async function apiLogoutUser(): Promise<void> {
  const token = getSavedSessionToken();
  if (token) {
    await tryApi('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': token },
      body: JSON.stringify({ sessionToken: token }),
    });
    const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
    writeLocal(
      LS_KEYS.users,
      users.map((u) => (u.sessionToken === token ? { ...u, isLoggedIn: false, sessionToken: null } : u)),
    );
  }
  setSavedSessionToken('');
}

export async function apiGetCurrentUser(): Promise<AppUser | null> {
  const token = getSavedSessionToken();
  if (!token) return null;

  const api = await tryApi<{ user: AppUser }>('/api/auth/me', {
    headers: { 'x-session-token': token },
  });
  if (api.ok) return api.data.user;
  if (api.status === 401) {
    setSavedSessionToken('');
    return null;
  }

  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
  const match = users.find((u) => u.sessionToken === token && u.isLoggedIn);
  if (!match) return null;
  const { password: _p, sessionToken: _s, ...publicUser } = match;
  return publicUser;
}

export async function apiAdminGetUsers(pin: string): Promise<AdminUsersSummary> {
  const api = await tryApi<AdminUsersSummary>('/api/admin/users', {
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return api.data;

  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []).map(
    ({ password: _p, sessionToken: _s, ...u }) => u,
  );
  const loggedInUsers = users.filter((u) => u.isLoggedIn);
  return {
    loggedInCount: loggedInUsers.length,
    totalCount: users.length,
    loggedInUsers,
    allUsers: users,
  };
}

export async function apiAdminForceLogoutUser(pin: string, userId: string): Promise<void> {
  const api = await tryApi(`/api/admin/users/${userId}/logout`, {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return;
  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
  writeLocal(
    LS_KEYS.users,
    users.map((u) => (u.id === userId ? { ...u, isLoggedIn: false, sessionToken: null } : u)),
  );
}

export async function apiAdminDeleteUser(pin: string, userId: string): Promise<void> {
  const api = await tryApi(`/api/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (api.ok) return;
  const users = readLocal<LocalUserRecord[]>(LS_KEYS.users, []);
  writeLocal(
    LS_KEYS.users,
    users.filter((u) => u.id !== userId),
  );
}

export async function apiGetMyOrders(phoneFallback?: string): Promise<AdminOrderItem[]> {
  const token = getSavedSessionToken();
  if (token) {
    const api = await tryApi<AdminOrderItem[]>('/api/orders/mine', {
      headers: { 'x-session-token': token },
    });
    if (api.ok) return api.data;
  }
  const orders = readLocal<AdminOrderItem[]>(LS_KEYS.orders, []);
  if (!phoneFallback) return [];
  return orders.filter((o) => o.customerPhone === phoneFallback);
}
