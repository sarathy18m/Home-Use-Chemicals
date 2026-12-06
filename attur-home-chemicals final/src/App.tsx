import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Home,
  MessageCircle,
  Mic,
  MicOff,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { AIAssistantDrawer } from './components/AIAssistantDrawer';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CustomerOrdersDrawer } from './components/CustomerOrdersDrawer';
import { Header } from './components/Header';
import { LocationDeliverySection } from './components/LocationDeliverySection';
import { PrivateFeedbackSection } from './components/PrivateFeedbackSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { UserLoginPage } from './components/UserLoginPage';
import { pickText, UI_TEXT } from './i18n';
import {
  AppUser,
  CartItem,
  LanguageMode,
  OrderConfirmation,
  Product,
  ProductVariant,
  StoreSettings,
} from './types';
import {
  apiGetCurrentUser,
  apiGetProducts,
  apiGetStore,
  apiLogoutUser,
  apiRateProduct,
} from './utils/api';
import { parseVoiceCommand, speakText } from './utils/voice';

export function App() {
  const [langMode, setLangMode] = useState<LanguageMode>('en');
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Voice recognition state
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Latest order notification banner
  const [recentOrderBanner, setRecentOrderBanner] = useState<OrderConfirmation | null>(null);

  const fetchAllData = useCallback(async () => {
    try {
      const [storeData, prodData, user] = await Promise.all([
        apiGetStore(),
        apiGetProducts(),
        apiGetCurrentUser(),
      ]);
      setSettings(storeData);
      setProducts(prodData);
      setCurrentUser(user);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = async () => {
    await apiLogoutUser();
    setCurrentUser(null);
    setCart([]);
    setIsCartOpen(false);
    setIsMyOrdersOpen(false);
    setRecentOrderBanner(null);
  };

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (!map.has(p.categoryEn)) map.set(p.categoryEn, p.categoryTa);
    }
    return Array.from(map.entries()).map(([en, ta]) => ({ en, ta }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'All' && p.categoryEn !== selectedCategory) return false;
      if (onlyInStock && p.stockStatus === 'out_of_stock') return false;
      if (!q) return true;
      const hay = `${p.nameEn} ${p.nameTa} ${p.categoryEn} ${p.categoryTa} ${p.descriptionEn} ${p.descriptionTa} ${p.variants
        .map((v) => `${v.labelEn} ${v.labelTa}`)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, search, selectedCategory, onlyInStock]);

  const handleAddToCart = (product: Product, variant: ProductVariant) => {
    if (product.stockStatus === 'out_of_stock' || variant.stockCount <= 0) return;
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.product.id === product.id && i.variant.id === variant.id,
      );
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id && i.variant.id === variant.id
            ? { ...i, quantity: i.quantity + 1 }
            : i,
        );
      }
      return [...prev, { product, variant, quantity: 1 }];
    });
  };

  const handleUpdateQty = (productId: string, variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId && i.variant.id === variantId
            ? { ...i, quantity: i.quantity + delta }
            : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.variant.id === variantId)),
    );
  };

  const handleRateProduct = async (productId: string, rating: number) => {
    const updated = await apiRateProduct(productId, rating);
    if (updated) {
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
  };

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognition;
          webkitSpeechRecognition?: new () => SpeechRecognition;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceFeedback(
        pickText(
          langMode,
          'Voice recognition is supported in Chrome/Edge mobile & desktop browsers. You can also use the AI Assistant.',
          'குரல் தேடல் Chrome / Edge உலாவிகளில் செயல்படும். AI உதவியாளரையும் பயன்படுத்தலாம்.',
        ),
      );
      return;
    }

    const rec = new SpeechRec();
    recognitionRef.current = rec;
    rec.lang = langMode === 'ta' ? 'ta-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    setIsListening(true);
    setVoiceFeedback(
      pickText(langMode, UI_TEXT.listeningLabel.en, UI_TEXT.listeningLabel.ta),
    );

    rec.onresult = (event: SpeechRecognitionEvent) => {
      const spoken = event.results[0]?.[0]?.transcript || '';
      setIsListening(false);
      if (!spoken) return;

      const parsed = parseVoiceCommand(spoken, products);
      setSearch(parsed.searchTerm);

      if (parsed.matchedProduct && parsed.matchedVariant) {
        if (parsed.shouldAdd) {
          handleAddToCart(parsed.matchedProduct, parsed.matchedVariant);
          const msg = pickText(
            langMode,
            `Added "${parsed.matchedProduct.nameEn} (${parsed.matchedVariant.labelEn})" from your voice: "${spoken}"`,
            `உங்கள் குரல் மூலம் "${parsed.matchedProduct.nameTa} (${parsed.matchedVariant.labelTa})" சேர்க்கப்பட்டது`,
          );
          setVoiceFeedback(msg);
          speakText(msg, langMode === 'ta' ? 'ta-IN' : 'en-IN');
        } else {
          const msg = pickText(
            langMode,
            `Showing "${parsed.matchedProduct.nameEn}" (${parsed.matchedVariant.labelEn} — ₹${parsed.matchedVariant.price})`,
            `காட்டுகிறது: "${parsed.matchedProduct.nameTa}" (${parsed.matchedVariant.labelTa} — ₹${parsed.matchedVariant.price})`,
          );
          setVoiceFeedback(msg);
          speakText(msg, langMode === 'ta' ? 'ta-IN' : 'en-IN');
        }
      } else {
        setVoiceFeedback(
          pickText(
            langMode,
            `Searched for: "${spoken}"`,
            `தேடியது: "${spoken}"`,
          ),
        );
      }
    };

    rec.onerror = () => {
      setIsListening(false);
      setVoiceFeedback(
        pickText(
          langMode,
          'Could not hear clearly. Tap Voice and try again.',
          'தெளிவாகக் கேட்கவில்லை. மீண்டும் குரல் பொத்தானை அழுத்தவும்.',
        ),
      );
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.start();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-700 border-t-transparent" />
          <p className="mt-3 text-xs font-bold text-slate-600">Loading store...</p>
        </div>
      </div>
    );
  }

  // Enforce Login Gate: customers must complete the Login page before entering the main app
  if (!currentUser) {
    return (
      <>
        <UserLoginPage
          langMode={langMode}
          onChangeLangMode={setLangMode}
          settings={settings}
          onSuccess={(user) => setCurrentUser(user)}
          onOpenAdmin={() => setIsAdminOpen(true)}
        />
        <AdminDashboardModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          products={products}
          settings={settings}
          langMode={langMode}
          onDataChanged={fetchAllData}
        />
      </>
    );
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.variant.price * i.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-20 text-slate-900 sm:pb-0">
      <Header
        settings={settings}
        langMode={langMode}
        onChangeLangMode={setLangMode}
        search={search}
        onSearchChange={setSearch}
        isListening={isListening}
        onToggleVoice={handleToggleVoice}
        cartCount={cartCount}
        currentUser={currentUser}
        onOpenLoginPage={() => {}}
        onLogout={handleLogout}
        onOpenMyOrders={() => setIsMyOrdersOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
      />

      {/* Order Placed Live Notification Banner */}
      {recentOrderBanner && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-3">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-900">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {pickText(langMode, UI_TEXT.orderPlacedSuccess.en, UI_TEXT.orderPlacedSuccess.ta)} (
              {recentOrderBanner.orderCode}) —{' '}
              {pickText(
                langMode,
                recentOrderBanner.estimatedDeliveryEn,
                recentOrderBanner.estimatedDeliveryTa,
              )}
            </span>
            <a
              href={recentOrderBanner.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-green-600 px-3 py-1 text-white hover:bg-green-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Voice Feedback Strip */}
      {voiceFeedback && (
        <div className="border-b border-indigo-200 bg-indigo-50 px-4 py-2.5 text-center text-xs font-semibold text-indigo-900">
          {voiceFeedback}
        </div>
      )}

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 md:grid-cols-12 md:py-12 lg:px-8">
          <div className="md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs">
                <Home className="h-3.5 w-3.5" />
                {pickText(langMode, UI_TEXT.homeSupplyBadge.en, UI_TEXT.homeSupplyBadge.ta)}
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">
                {pickText(langMode, `Welcome, ${currentUser.name}!`, `வணக்கம், ${currentUser.name}!`)}
              </span>
            </div>

            <h2 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {pickText(langMode, UI_TEXT.heroTitle.en, UI_TEXT.heroTitle.ta)}
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
              {pickText(langMode, UI_TEXT.heroSubtitle.en, UI_TEXT.heroSubtitle.ta)}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-xs transition-all ${
                  isListening
                    ? 'voice-pulse bg-emerald-600 text-white'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                {pickText(langMode, UI_TEXT.voiceButton.en, UI_TEXT.voiceButton.ta)}
              </button>

              <button
                type="button"
                onClick={() => setIsAssistantOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200 bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-xs hover:bg-indigo-50"
              >
                <Bot className="h-5 w-5" />
                {pickText(langMode, UI_TEXT.aiAssistantTitle.en, UI_TEXT.aiAssistantTitle.ta)}
              </button>

              <button
                type="button"
                onClick={() =>
                  speakText(
                    langMode === 'ta' ? UI_TEXT.heroSubtitle.ta : UI_TEXT.heroSubtitle.en,
                    langMode === 'ta' ? 'ta-IN' : 'en-IN',
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
              >
                <Volume2 className="h-5 w-5 text-emerald-700" />
                {pickText(langMode, 'Listen', 'கேட்கவும்')}
              </button>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 uppercase">
                <Sparkles className="h-4 w-4" />
                {pickText(langMode, 'How Ordering Works', 'ஆர்டர் செய்யும் முறை')}
              </div>
              <ol className="mt-3 space-y-2.5 text-xs text-slate-700">
                <li className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                    1
                  </span>
                  <span>
                    {pickText(
                      langMode,
                      'Choose product & pack size (1 Litre, 0.5 kg) — or speak into Voice Search!',
                      'பொருள் மற்றும் அளவை (1 லிட்டர், 0.5 கிலோ) தேர்ந்தெடுக்கவும் — அல்லது குரலில் சொல்லுங்கள்!',
                    )}
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                    2
                  </span>
                  <span>
                    {pickText(
                      langMode,
                      'Select Home Pickup (no retail shop) or Attur Bus Stand / Rasipuram Kootroad delivery.',
                      'வீட்டில் நேரில் வாங்குதல் அல்லது ஆத்தூர் பேருந்து நிலையம் / ராசிபுரம் கூட்ரோடு டெலிவரியைத் தேர்ந்தெடுக்கவும்.',
                    )}
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                    3
                  </span>
                  <span>
                    {pickText(
                      langMode,
                      'Order goes directly to Owner WhatsApp & you get instant stock-based delivery date!',
                      'ஆர்டர் நேரடியாக உரிமையாளர் வாட்ஸ்அப்பிற்கு செல்லும் & டெலிவரி நாட்கள் உடனே அறிவிக்கப்படும்!',
                    )}
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Product Catalog */}
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Category Pills + In-Stock Filter */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                  selectedCategory === 'All'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-400'
                }`}
              >
                {pickText(langMode, UI_TEXT.allCategories.en, UI_TEXT.allCategories.ta)}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.en}
                  type="button"
                  onClick={() => setSelectedCategory(cat.en)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    selectedCategory === cat.en
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {pickText(langMode, cat.en, cat.ta)}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-emerald-700"
              />
              {pickText(langMode, 'In Stock Only', 'கையிருப்பு மட்டும்')}
            </label>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-bold text-slate-800">
                {pickText(langMode, 'No matching products found.', 'பொருட்கள் எதுவும் இல்லை.')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('All');
                  setOnlyInStock(false);
                }}
                className="mt-4 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white"
              >
                {pickText(langMode, 'Show All Products', 'அனைத்தையும் காட்டு')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  langMode={langMode}
                  onAddToCart={handleAddToCart}
                  onRateProduct={handleRateProduct}
                  onOpenDetail={setActiveProduct}
                />
              ))}
            </div>
          )}
        </section>

        {/* Home Chemical Safety Guide */}
        <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-6">
            <div className="flex items-center gap-2 text-amber-900">
              <ShieldAlert className="h-5 w-5 text-amber-700" />
              <h2 className="text-base font-extrabold">
                {pickText(
                  langMode,
                  'Important Home Chemical Safety Rules',
                  'வீட்டு கெமிக்கல் பாதுகாப்பு விதிகள்',
                )}
              </h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  en: 'NEVER mix Acid with Bleaching Powder or Bleaching Water (causes toxic fumes).',
                  ta: 'ஆசிட் உடன் பிளீச்சிங் பவுடர் அல்லது பிளீச்சிங் வாட்டரை ஒருபோதும் கலக்காதீர்கள்.',
                },
                {
                  en: 'Always wear rubber gloves and slippers while using Bathroom/Tile Acid.',
                  ta: 'ஆசிட் பயன்படுத்தும்போது கையுறை மற்றும் செருப்பு அணிந்து பயன்படுத்தவும்.',
                },
                {
                  en: 'Keep all chemical bottles tightly capped and away from children.',
                  ta: 'அனைத்து கெமிக்கல் பாட்டில்களையும் மூடி குழந்தைகள் கைக்கு எட்டாமல் வைக்கவும்.',
                },
                {
                  en: 'Wash hands and utensils thoroughly with clean water after cleaning.',
                  ta: 'சுத்தம் செய்த பின் கைகளையும் பாத்திரங்களையும் சுத்தமான தண்ணீரில் கழுவவும்.',
                },
              ].map((tip) => (
                <div
                  key={tip.en}
                  className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-white p-3.5 text-xs font-medium text-slate-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{pickText(langMode, tip.en, tip.ta)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <LocationDeliverySection settings={settings} langMode={langMode} />

        <PrivateFeedbackSection
          products={products}
          langMode={langMode}
          currentUser={currentUser}
          onFeedbackSubmitted={fetchAllData}
        />
      </main>

      <footer className="border-t border-slate-200 bg-slate-900 px-4 py-8 text-center text-xs text-slate-400">
        <p className="font-bold text-white">
          {settings
            ? pickText(langMode, settings.brandNameEn, settings.brandNameTa)
            : 'Attur Home Care Chemicals'}
        </p>
        <p className="mt-1">
          {pickText(
            langMode,
            'Home-based chemical supply (No Retail Shop) · Attur Bus Stand · Rasipuram Kootroad · Attur',
            'வீட்டிலிருந்தே நேரடி கெமிக்கல் விற்பனை (கடை இல்லை) · ஆத்தூர் பேருந்து நிலையம் · ராசிபுரம் கூட்ரோடு',
          )}
        </p>
      </footer>

      {/* Mobile Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-200 bg-white px-4 py-3 shadow-lg sm:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex w-full items-center justify-between rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {cartCount} {pickText(langMode, 'items', 'பொருட்கள்')} · ₹{cartTotal}
            </span>
            <span>{pickText(langMode, 'Order on WhatsApp →', 'வாட்ஸ்அப் ஆர்டர் →')}</span>
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductDetailModal
        key={activeProduct?.id ?? 'none'}
        product={activeProduct}
        langMode={langMode}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        settings={settings}
        langMode={langMode}
        currentUser={currentUser}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderSuccess={(conf) => {
          setRecentOrderBanner(conf);
          setCart([]);
          fetchAllData();
        }}
      />

      <CustomerOrdersDrawer
        isOpen={isMyOrdersOpen}
        onClose={() => setIsMyOrdersOpen(false)}
        currentUser={currentUser}
        langMode={langMode}
      />

      <AIAssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        products={products}
        settings={settings}
        langMode={langMode}
        onAddToCart={handleAddToCart}
      />

      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        products={products}
        settings={settings}
        langMode={langMode}
        onDataChanged={fetchAllData}
      />
    </div>
  );
}

export default App;
