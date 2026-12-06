import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  MessageCircle,
  MessageSquareLock,
  Package,
  Plus,
  Save,
  Settings,
  ShoppingBag,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import {
  apiAdminDeleteFeedback,
  apiAdminDeleteOrder,
  apiAdminDeleteProduct,
  apiAdminDeleteUser,
  apiAdminForceLogoutUser,
  apiAdminGetFeedback,
  apiAdminGetOrders,
  apiAdminGetUsers,
  apiAdminMarkFeedbackRead,
  apiAdminSaveProduct,
  apiAdminSaveSettings,
  apiAdminUpdateOrderStatus,
  apiAdminVerify,
} from '../utils/api';
import {
  AdminOrderItem,
  AdminUsersSummary,
  DeliveryZone,
  LanguageMode,
  PrivateFeedbackItem,
  Product,
  ProductVariant,
  StockStatus,
  StoreSettings,
} from '../types';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  settings: StoreSettings | null;
  langMode: LanguageMode;
  onDataChanged: () => Promise<void>;
}

type AdminTab = 'products' | 'users' | 'feedback' | 'orders' | 'settings';

const IMAGE_CHOICES = [
  { label: 'Phenoil Bottle', value: '/images/chem-phenoil.svg' },
  { label: 'Soap Oil Can', value: '/images/chem-soap-oil.svg' },
  { label: 'Cleaning Acid', value: '/images/chem-acid.svg' },
  { label: 'Bleaching Powder', value: '/images/chem-bleaching.svg' },
  { label: 'Bleaching Water', value: '/images/chem-bleaching-water.svg' },
];

export function AdminDashboardModal({
  isOpen,
  onClose,
  products,
  settings,
  langMode,
  onDataChanged,
}: AdminDashboardModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  const [feedbackList, setFeedbackList] = useState<PrivateFeedbackItem[]>([]);
  const [ordersList, setOrdersList] = useState<AdminOrderItem[]>([]);
  const [usersSummary, setUsersSummary] = useState<AdminUsersSummary>({
    loggedInCount: 0,
    totalCount: 0,
    loggedInUsers: [],
    allUsers: [],
  });
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | AdminOrderItem['status']>('all');
  const [statusBanner, setStatusBanner] = useState('');

  // Quick inline edits map keyed by productId
  const [quickEdits, setQuickEdits] = useState<
    Record<string, { stockStatus: StockStatus; price: number; stockCount: number }>
  >({});

  // Full product editor state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Settings editor state
  const [settingsForm, setSettingsForm] = useState<
    (StoreSettings & { newPin?: string }) | null
  >(null);

  const loadOwnerData = useCallback(async (pin: string) => {
    const [fb, ord, usr] = await Promise.all([
      apiAdminGetFeedback(pin),
      apiAdminGetOrders(pin),
      apiAdminGetUsers(pin),
    ]);
    setFeedbackList(fb);
    setOrdersList(ord);
    setUsersSummary(usr);
  }, []);

  useEffect(() => {
    const initial: Record<string, { stockStatus: StockStatus; price: number; stockCount: number }> =
      {};
    for (const p of products) {
      initial[p.id] = {
        stockStatus: p.stockStatus,
        price: p.variants[0]?.price ?? 0,
        stockCount: p.variants[0]?.stockCount ?? 0,
      };
    }
    setQuickEdits(initial);
  }, [products]);

  useEffect(() => {
    if (isOpen && settings && !settingsForm) {
      setSettingsForm({ ...settings, newPin: '' });
    }
  }, [isOpen, settings, settingsForm]);

  useEffect(() => {
    if (isOpen && verifiedPin) {
      loadOwnerData(verifiedPin);
    }
  }, [isOpen, verifiedPin, loadOwnerData]);

  if (!isOpen) return null;

  const flashBanner = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner(''), 2500);
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const ok = await apiAdminVerify(pinInput);
    if (!ok) {
      setAuthError('Incorrect PIN (Default PIN is 1234)');
      return;
    }
    setVerifiedPin(pinInput);
    if (settings) setSettingsForm({ ...settings, newPin: '' });
  };

  const handleQuickSaveProduct = async (product: Product) => {
    if (!verifiedPin) return;
    const patch = quickEdits[product.id];
    if (!patch) return;

    const updatedVariants = product.variants.map((v, idx) =>
      idx === 0 ? { ...v, price: patch.price, stockCount: patch.stockCount } : v,
    );

    const ok = await apiAdminSaveProduct(
      verifiedPin,
      {
        id: product.id,
        stockStatus: patch.stockStatus,
        variants: updatedVariants,
      },
      false,
    );

    if (ok) {
      await onDataChanged();
      flashBanner(`Updated ${product.nameEn}!`);
    }
  };

  const startNewProduct = () => {
    setIsNewProduct(true);
    setEditingProduct({
      nameEn: '',
      nameTa: '',
      categoryEn: 'Floor & Disinfectant',
      categoryTa: 'தரை மற்றும் கிருமிநாசினி',
      descriptionEn: '',
      descriptionTa: '',
      usageEn: '',
      usageTa: '',
      safetyNoteEn: 'Keep out of reach of children.',
      safetyNoteTa: 'குழந்தைகள் கைக்கு எட்டாத இடத்தில் வைக்கவும்.',
      image: '/images/chem-phenoil.svg',
      stockStatus: 'in_stock',
      deliveryDaysInStock: '1–2 days',
      deliveryDaysLowStock: '3–4 days',
      isFeatured: true,
      variants: [
        {
          id: `v-${Date.now()}-1`,
          labelEn: '1 Litre',
          labelTa: '1 லிட்டர்',
          volumeMl: 1000,
          price: 50,
          stockCount: 25,
        },
      ],
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedPin || !editingProduct) return;

    const ok = await apiAdminSaveProduct(verifiedPin, editingProduct, isNewProduct);

    if (ok) {
      await onDataChanged();
      setEditingProduct(null);
      flashBanner(isNewProduct ? 'Product added!' : 'Product updated!');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!verifiedPin) return;
    if (!window.confirm('Delete this product?')) return;
    const ok = await apiAdminDeleteProduct(verifiedPin, id);
    if (ok) {
      await onDataChanged();
      flashBanner('Product deleted.');
    }
  };

  const handleMarkFeedbackRead = async (id: string) => {
    if (!verifiedPin) return;
    await apiAdminMarkFeedbackRead(verifiedPin, id);
    loadOwnerData(verifiedPin);
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!verifiedPin) return;
    await apiAdminDeleteFeedback(verifiedPin, id);
    loadOwnerData(verifiedPin);
    flashBanner('Feedback deleted.');
  };

  const handleUpdateOrderStatus = async (id: string, status: AdminOrderItem['status']) => {
    if (!verifiedPin) return;
    await apiAdminUpdateOrderStatus(verifiedPin, id, status);
    loadOwnerData(verifiedPin);
    flashBanner(`Order marked as ${status}`);
  };

  const handleDeleteOrder = async (id: string) => {
    if (!verifiedPin) return;
    if (!window.confirm('Remove this order record?')) return;
    await apiAdminDeleteOrder(verifiedPin, id);
    loadOwnerData(verifiedPin);
    flashBanner('Order removed.');
  };

  const handleForceLogoutUser = async (id: string) => {
    if (!verifiedPin) return;
    await apiAdminForceLogoutUser(verifiedPin, id);
    await loadOwnerData(verifiedPin);
    await onDataChanged();
    flashBanner('User logged out.');
  };

  const handleDeleteUser = async (id: string) => {
    if (!verifiedPin) return;
    if (!window.confirm('Delete this user account?')) return;
    await apiAdminDeleteUser(verifiedPin, id);
    await loadOwnerData(verifiedPin);
    await onDataChanged();
    flashBanner('User deleted.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedPin || !settingsForm) return;
    const updatedSettings = await apiAdminSaveSettings(verifiedPin, settingsForm);
    setSettingsForm({ ...updatedSettings, newPin: '' });
    if (settingsForm.newPin && settingsForm.newPin.trim().length >= 4) {
      setVerifiedPin(settingsForm.newPin.trim());
    }
    await onDataChanged();
    flashBanner('All website, WhatsApp, address & delivery settings saved!');
  };

  const updateZone = (idx: number, patch: Partial<DeliveryZone>) => {
    if (!settingsForm) return;
    const next = [...settingsForm.deliveryZones];
    next[idx] = { ...next[idx], ...patch };
    setSettingsForm({ ...settingsForm, deliveryZones: next });
  };

  const addDeliveryZone = () => {
    if (!settingsForm) return;
    setSettingsForm({
      ...settingsForm,
      deliveryZones: [
        ...settingsForm.deliveryZones,
        {
          id: `zone-${Date.now()}`,
          nameEn: 'New Attur Area',
          nameTa: 'புதிய ஆத்தூர் பகுதி',
          fee: 25,
          etaInStockEn: 'Within 1–2 days',
          etaInStockTa: '1–2 நாட்களுக்குள் டெலிவரி',
          etaLowStockEn: 'Within 3–4 days',
          etaLowStockTa: '3–4 நாட்களுக்குள் டெலிவரி',
        },
      ],
    });
  };

  const unreadFeedbackCount = feedbackList.filter((f) => !f.isRead).length;
  const filteredOrders =
    orderStatusFilter === 'all'
      ? ordersList
      : ordersList.filter((o) => o.status === orderStatusFilter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-extrabold">
                {pickText(langMode, UI_TEXT.adminOwnerTitle.en, UI_TEXT.adminOwnerTitle.ta)}
              </h2>
              <p className="text-[11px] text-slate-300">
                Full Owner Access: Products, Prices, Stock, Delivery Zones, WhatsApp, Address &amp;
                Private Feedback
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Panel"
            className="rounded-full p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* PIN Gate */}
        {!verifiedPin ? (
          <form
            onSubmit={handleVerifyPin}
            className="mx-auto flex w-full max-w-sm flex-col items-center justify-center p-10 text-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">Owner Login</h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter your Owner PIN to manage the entire website. (Default PIN: <strong>1234</strong>)
            </p>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter PIN (1234)"
              className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-base font-bold tracking-widest focus:border-emerald-600 focus:outline-none"
            />
            {authError && <p className="mt-2 text-xs font-semibold text-rose-600">{authError}</p>}
            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Unlock Owner Panel
            </button>
          </form>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-2.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    activeTab === 'products'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  Products &amp; Stock ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    activeTab === 'users'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Logged-In Users ({usersSummary.loggedInCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    activeTab === 'feedback'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <MessageSquareLock className="h-3.5 w-3.5" />
                  Private Feedback ({feedbackList.length})
                  {unreadFeedbackCount > 0 && (
                    <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                      {unreadFeedbackCount} new
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    activeTab === 'orders'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Orders ({ordersList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                    activeTab === 'settings'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                  Store, Delivery &amp; WhatsApp
                </button>
              </div>

              {statusBanner && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <Check className="h-3.5 w-3.5" />
                  {statusBanner}
                </span>
              )}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* PRODUCTS TAB */}
              {activeTab === 'products' && !editingProduct && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Products, Quick Price &amp; Stock Manager
                      </h3>
                      <p className="text-xs text-slate-500">
                        Quickly update price, stock count, or availability inline, or click Edit for
                        full Tamil/English details &amp; extra pack sizes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startNewProduct}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      <Plus className="h-4 w-4" />
                      Add Product
                    </button>
                  </div>

                  <div className="space-y-3">
                    {products.map((p) => {
                      const q = quickEdits[p.id] ?? {
                        stockStatus: p.stockStatus,
                        price: p.variants[0]?.price ?? 0,
                        stockCount: p.variants[0]?.stockCount ?? 0,
                      };
                      return (
                        <div
                          key={p.id}
                          className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.nameEn}
                              className="h-14 w-14 shrink-0 rounded-xl bg-white object-contain p-1"
                            />
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {p.nameEn} <span className="text-slate-500">· {p.nameTa}</span>
                              </p>
                              <p className="text-xs text-slate-600">
                                {p.variants[0]?.labelEn} ({p.variants.length}{' '}
                                {p.variants.length === 1 ? 'pack' : 'packs'})
                              </p>
                            </div>
                          </div>

                          {/* Quick inline controls */}
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={q.stockStatus}
                              onChange={(e) =>
                                setQuickEdits({
                                  ...quickEdits,
                                  [p.id]: {
                                    ...q,
                                    stockStatus: e.target.value as StockStatus,
                                  },
                                })
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                            >
                              <option value="in_stock">In Stock</option>
                              <option value="low_stock">Limited Stock</option>
                              <option value="out_of_stock">Out of Stock</option>
                            </select>

                            <label className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                              <span className="font-semibold text-slate-500">₹</span>
                              <input
                                type="number"
                                value={q.price}
                                onChange={(e) =>
                                  setQuickEdits({
                                    ...quickEdits,
                                    [p.id]: { ...q, price: Number(e.target.value) },
                                  })
                                }
                                className="w-14 font-bold text-slate-900 focus:outline-none"
                              />
                            </label>

                            <label className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                              <span className="text-slate-500">Qty:</span>
                              <input
                                type="number"
                                value={q.stockCount}
                                onChange={(e) =>
                                  setQuickEdits({
                                    ...quickEdits,
                                    [p.id]: { ...q, stockCount: Number(e.target.value) },
                                  })
                                }
                                className="w-12 font-bold text-slate-900 focus:outline-none"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() => handleQuickSaveProduct(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                            >
                              <Save className="h-3.5 w-3.5" />
                              Save
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setIsNewProduct(false);
                                setEditingProduct(JSON.parse(JSON.stringify(p)));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Full Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete product"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FULL PRODUCT FORM */}
              {activeTab === 'products' && editingProduct && (
                <form onSubmit={handleSaveProduct} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {isNewProduct ? 'Add New Chemical Product' : `Edit: ${editingProduct.nameEn}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs font-bold text-slate-600 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Name (English)"
                      value={editingProduct.nameEn || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, nameEn: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Name (Tamil / தமிழ்)"
                      value={editingProduct.nameTa || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, nameTa: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Category (English)"
                      value={editingProduct.categoryEn || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, categoryEn: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Category (Tamil)"
                      value={editingProduct.categoryTa || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, categoryTa: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <select
                      value={editingProduct.stockStatus || 'in_stock'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          stockStatus: e.target.value as StockStatus,
                        })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                    >
                      <option value="in_stock">In Stock</option>
                      <option value="low_stock">Limited Stock</option>
                      <option value="out_of_stock">Out of Stock</option>
                    </select>
                    <select
                      value={editingProduct.image || '/images/chem-phenoil.svg'}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, image: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                    >
                      {IMAGE_CHOICES.map((img) => (
                        <option key={img.value} value={img.value}>
                          Icon: {img.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Delivery Days (In Stock, e.g. 1–2 days)"
                      value={editingProduct.deliveryDaysInStock || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          deliveryDaysInStock: e.target.value,
                        })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Delivery Days (Limited Stock, e.g. 3–4 days)"
                      value={editingProduct.deliveryDaysLowStock || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          deliveryDaysLowStock: e.target.value,
                        })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <textarea
                      rows={2}
                      placeholder="Description (English)"
                      value={editingProduct.descriptionEn || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, descriptionEn: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Description (Tamil)"
                      value={editingProduct.descriptionTa || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, descriptionTa: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Usage Instructions (English)"
                      value={editingProduct.usageEn || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, usageEn: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Usage Instructions (Tamil)"
                      value={editingProduct.usageTa || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, usageTa: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Safety Warning (English)"
                      value={editingProduct.safetyNoteEn || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, safetyNoteEn: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Safety Warning (Tamil)"
                      value={editingProduct.safetyNoteTa || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, safetyNoteTa: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  {/* Pack Sizes / Variants */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-900">
                        Pack Sizes, Prices (₹) &amp; Stock Count
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            variants: [
                              ...(editingProduct.variants || []),
                              {
                                id: `v-${Date.now()}`,
                                labelEn: '5 Litre Can',
                                labelTa: '5 லிட்டர் கேன்',
                                volumeMl: 5000,
                                price: 240,
                                stockCount: 10,
                              },
                            ],
                          })
                        }
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-xs"
                      >
                        + Add Pack Size
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(editingProduct.variants || []).map((v: ProductVariant, idx: number) => (
                        <div key={v.id} className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                          <input
                            type="text"
                            placeholder="Label EN (e.g. 1 Litre)"
                            value={v.labelEn}
                            onChange={(e) => {
                              const next = [...(editingProduct.variants || [])];
                              next[idx] = { ...v, labelEn: e.target.value };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Label TA"
                            value={v.labelTa}
                            onChange={(e) => {
                              const next = [...(editingProduct.variants || [])];
                              next[idx] = { ...v, labelTa: e.target.value };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            placeholder="ml / g"
                            value={v.volumeMl}
                            onChange={(e) => {
                              const next = [...(editingProduct.variants || [])];
                              next[idx] = { ...v, volumeMl: Number(e.target.value) };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            placeholder="Price ₹"
                            value={v.price}
                            onChange={(e) => {
                              const next = [...(editingProduct.variants || [])];
                              next[idx] = { ...v, price: Number(e.target.value) };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            placeholder="Stock qty"
                            value={v.stockCount}
                            onChange={(e) => {
                              const next = [...(editingProduct.variants || [])];
                              next[idx] = { ...v, stockCount: Number(e.target.value) };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = (editingProduct.variants || []).filter(
                                (_, i) => i !== idx,
                              );
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Save className="h-4 w-4" />
                    Save Product Changes
                  </button>
                </form>
              )}

              {/* LOGGED-IN USERS TAB */}
              {activeTab === 'users' && (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <p className="text-xs font-bold text-emerald-800 uppercase">
                        Currently Logged-In Users
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-emerald-900">
                        {usersSummary.loggedInCount}
                      </p>
                      <p className="mt-1 text-xs text-emerald-700">
                        {usersSummary.loggedInUsers.length > 0
                          ? `Names: ${usersSummary.loggedInUsers.map((u) => u.name).join(', ')}`
                          : 'No customers currently logged in'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs font-bold text-slate-600 uppercase">
                        Total Registered Customers
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-slate-900">
                        {usersSummary.totalCount}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        All customer accounts created in your store
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-extrabold text-slate-900">
                      Active Logged-In Customers ({usersSummary.loggedInCount})
                    </h3>
                    {usersSummary.loggedInUsers.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                        No users are currently logged in.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {usersSummary.loggedInUsers.map((u) => (
                          <div
                            key={u.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-3.5"
                          >
                            <div className="flex items-center gap-3">
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                              <div>
                                <p className="text-sm font-bold text-slate-900">{u.name}</p>
                                <p className="text-xs text-slate-500">
                                  Mobile: {u.phone} · Logged in:{' '}
                                  {new Date(u.lastLoginAt).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleForceLogoutUser(u.id)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                              Log Out User
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-extrabold text-slate-900">
                      All Registered Customer Accounts ({usersSummary.totalCount})
                    </h3>
                    {usersSummary.allUsers.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                        No registered customers yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {usersSummary.allUsers.map((u) => (
                          <div
                            key={u.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-slate-900">{u.name}</p>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    u.isLoggedIn
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {u.isLoggedIn ? 'Logged In' : 'Logged Out'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">
                                Mobile: {u.phone} · Last Login:{' '}
                                {new Date(u.lastLoginAt).toLocaleString()}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete user"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PRIVATE FEEDBACK TAB */}
              {activeTab === 'feedback' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Only you (Owner) can see these customer feedback messages. Public users only
                    see star rating averages.
                  </p>
                  {feedbackList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                      No private customer feedback messages yet.
                    </div>
                  ) : (
                    feedbackList.map((fb) => (
                      <div
                        key={fb.id}
                        className={`rounded-2xl border p-4 ${
                          fb.isRead
                            ? 'border-slate-200 bg-white'
                            : 'border-emerald-300 bg-emerald-50/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {fb.customerName}{' '}
                              {fb.phone && (
                                <span className="text-xs font-normal text-slate-500">
                                  ({fb.phone})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {new Date(fb.createdAt).toLocaleString()}
                              {fb.rating ? ` · Rated ${fb.rating}/5 ★` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {!fb.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkFeedbackRead(fb.id)}
                                className="rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Mark Read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteFeedback(fb.id)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete feedback"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-slate-800">{fb.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'new', 'confirmed', 'delivered'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`rounded-full px-3.5 py-1 text-xs font-bold capitalize ${
                          orderStatusFilter === status
                            ? 'bg-emerald-700 text-white'
                            : 'border border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                      No matching customer orders yet.
                    </div>
                  ) : (
                    filteredOrders.map((ord) => {
                      const cleanCustPhone = ord.customerPhone.replace(/[^\d]/g, '');
                      const waPhone =
                        cleanCustPhone.length === 10 ? `91${cleanCustPhone}` : cleanCustPhone;
                      return (
                        <div
                          key={ord.id}
                          className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-extrabold text-slate-900">
                                {ord.orderCode} — {ord.customerName} ({ord.customerPhone})
                              </p>
                              <p className="text-xs text-slate-600">
                                {ord.deliveryZoneLabel}
                                {ord.customerAddress ? ` · ${ord.customerAddress}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <a
                                href={`https://wa.me/${waPhone}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-green-700"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Reply
                              </a>
                              <select
                                value={ord.status}
                                onChange={(e) =>
                                  handleUpdateOrderStatus(
                                    ord.id,
                                    e.target.value as AdminOrderItem['status'],
                                  )
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                              >
                                <option value="new">New</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="delivered">Delivered</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(ord.id)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                                title="Delete order"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {ord.items.map((i, idx) => (
                              <span
                                key={idx}
                                className="rounded-md bg-white px-2 py-1 text-xs font-medium text-slate-700"
                              >
                                {i.nameEn} ({i.labelEn}) × {i.quantity} = ₹{i.lineTotal}
                              </span>
                            ))}
                          </div>
                          <p className="mt-2 text-xs font-bold text-emerald-800">
                            Total: ₹{ord.totalAmount} · ETA: {ord.estimatedDeliveryEn}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && settingsForm && (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Business Name (English)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.brandNameEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, brandNameEn: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Business Name (Tamil)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.brandNameTa}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, brandNameTa: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Owner WhatsApp Number (with 91 country code)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.whatsappNumber}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                        }
                        placeholder="919876543210"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        New Owner PIN (leave blank to keep current)
                      </label>
                      <input
                        type="password"
                        value={settingsForm.newPin || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, newPin: e.target.value })
                        }
                        placeholder="Min 4 characters"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Home Pickup Address (English)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.pickupAddressEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, pickupAddressEn: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Home Pickup Address (Tamil)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.pickupAddressTa}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, pickupAddressTa: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        No-Shop Notice (English)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.noShopNoticeEn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, noShopNoticeEn: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        No-Shop Notice (Tamil)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.noShopNoticeTa}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, noShopNoticeTa: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Google Maps Search / Pin Query for Your Home
                    </label>
                    <input
                      type="text"
                      value={settingsForm.mapQuery}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, mapQuery: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  {/* Delivery Zones Manager */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <Truck className="h-4 w-4 text-emerald-700" />
                        Delivery Areas, Fees (₹) &amp; Stock ETA
                      </p>
                      <button
                        type="button"
                        onClick={addDeliveryZone}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-xs"
                      >
                        + Add Area
                      </button>
                    </div>

                    <div className="space-y-3">
                      {settingsForm.deliveryZones.map((zone, idx) => (
                        <div
                          key={zone.id}
                          className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-3"
                        >
                          <input
                            type="text"
                            placeholder="Area Name (EN)"
                            value={zone.nameEn}
                            onChange={(e) => updateZone(idx, { nameEn: e.target.value })}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Area Name (TA)"
                            value={zone.nameTa}
                            onChange={(e) => updateZone(idx, { nameTa: e.target.value })}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-2">
                            <input
                              type="number"
                              placeholder="Fee ₹"
                              value={zone.fee}
                              onChange={(e) => updateZone(idx, { fee: Number(e.target.value) })}
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                            />
                            {settingsForm.deliveryZones.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsForm({
                                    ...settingsForm,
                                    deliveryZones: settingsForm.deliveryZones.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  })
                                }
                                className="rounded-lg bg-rose-50 px-2 text-xs font-semibold text-rose-600"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="In-Stock ETA (EN)"
                            value={zone.etaInStockEn}
                            onChange={(e) => updateZone(idx, { etaInStockEn: e.target.value })}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="In-Stock ETA (TA)"
                            value={zone.etaInStockTa}
                            onChange={(e) => updateZone(idx, { etaInStockTa: e.target.value })}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Low-Stock ETA (EN)"
                            value={zone.etaLowStockEn}
                            onChange={(e) => updateZone(idx, { etaLowStockEn: e.target.value })}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Save className="h-4 w-4" />
                    Save All Store Settings
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
