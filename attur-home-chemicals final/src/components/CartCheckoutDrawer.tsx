import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  Volume2,
  X,
} from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { AppUser, CartItem, LanguageMode, OrderConfirmation, StoreSettings } from '../types';
import { apiPlaceOrder } from '../utils/api';
import { speakText } from '../utils/voice';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings | null;
  langMode: LanguageMode;
  currentUser: AppUser | null;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onOrderSuccess: (confirmation: OrderConfirmation) => void;
}

export function CartCheckoutDrawer({
  isOpen,
  onClose,
  items,
  settings,
  langMode,
  currentUser,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartCheckoutDrawerProps) {
  const zones = settings?.deliveryZones ?? [];
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone ?? '');

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);
  const [deliveryZoneId, setDeliveryZoneId] = useState(zones[1]?.id ?? zones[0]?.id ?? 'home-pickup');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  if (!isOpen) return null;

  const activeZone = zones.find((z) => z.id === deliveryZoneId) ?? zones[0];
  const subtotal = items.reduce((sum, i) => sum + i.variant.price * i.quantity, 0);
  const deliveryFee = items.length === 0 ? 0 : activeZone?.fee ?? 0;
  const totalAmount = subtotal + deliveryFee;

  const needsBatchPrep = items.some(
    (i) => i.product.stockStatus === 'low_stock' || i.quantity > i.variant.stockCount,
  );
  const liveEtaText = activeZone
    ? needsBatchPrep
      ? pickText(langMode, activeZone.etaLowStockEn, activeZone.etaLowStockTa)
      : pickText(langMode, activeZone.etaInStockEn, activeZone.etaInStockTa)
    : '1–2 days';

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeZone || items.length === 0) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const data = await apiPlaceOrder({
        customerName,
        customerPhone,
        deliveryZoneId: activeZone.id,
        customerAddress,
        notes,
        items: items.map((i) => ({
          productId: i.product.id,
          variantId: i.variant.id,
          quantity: i.quantity,
        })),
      });

      setConfirmation(data);
      onOrderSuccess(data);

      // Trigger customer browser notification if supported & permitted
      if ('Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification(
            pickText(langMode, UI_TEXT.orderPlacedSuccess.en, UI_TEXT.orderPlacedSuccess.ta),
            {
              body: `${data.orderCode} · ${pickText(
                langMode,
                data.estimatedDeliveryEn,
                data.estimatedDeliveryTa,
              )}`,
            },
          );
        } else if (Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }
      }

      // Open WhatsApp message directly for owner
      window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmation(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={handleClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col bg-slate-50 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-emerald-700" />
            <h2 className="text-base font-extrabold text-slate-900">
              {pickText(langMode, UI_TEXT.cartTitle.en, UI_TEXT.cartTitle.ta)}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Confirmation Notification State */}
        {confirmation ? (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6">
            <div className="rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-xs">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <Bell className="h-3.5 w-3.5" />
                {pickText(langMode, 'Customer Notification', 'வாடிக்கையாளர் அறிவிப்பு')}
              </div>

              <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                {pickText(langMode, UI_TEXT.orderPlacedSuccess.en, UI_TEXT.orderPlacedSuccess.ta)}
              </h3>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Order ID: <span className="text-slate-900">{confirmation.orderCode}</span>
              </p>

              {/* Stock-Based Delivery Decision Box */}
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <Clock className="h-4 w-4" />
                  {pickText(
                    langMode,
                    'Estimated Delivery / Pickup (Based on Stock Availability):',
                    'கையிருப்பின் அடிப்படையில் டெலிவரி / நேரில் பெறும் நேரம்:',
                  )}
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-800">
                  {pickText(
                    langMode,
                    `You will receive your order: ${confirmation.estimatedDeliveryEn}`,
                    `உங்கள் ஆர்டர் கிடைக்கும் நேரம்: ${confirmation.estimatedDeliveryTa}`,
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const msg =
                    langMode === 'ta'
                      ? `உங்கள் ஆர்டர் ${confirmation.orderCode} வெற்றிகரமாக பதிவு செய்யப்பட்டது. ${confirmation.estimatedDeliveryTa}. மொத்த தொகை ${confirmation.totalAmount} ரூபாய்.`
                      : `Your order ${confirmation.orderCode} is placed successfully. Expected delivery: ${confirmation.estimatedDeliveryEn}. Total amount ${confirmation.totalAmount} rupees.`;
                  speakText(msg, langMode === 'ta' ? 'ta-IN' : 'en-IN');
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Volume2 className="h-4 w-4 text-emerald-700" />
                {pickText(langMode, 'Listen Confirmation', 'அறிவிப்பைக் கேட்கவும்')}
              </button>

              {/* WhatsApp Send Action */}
              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
                <p className="text-xs text-slate-600">
                  {pickText(
                    langMode,
                    'Tap below if WhatsApp did not open automatically to send your order to the owner:',
                    'உரிமையாளரின் வாட்ஸ்அப் தானாகத் திறக்கவில்லை என்றால் கீழே கிளிக் செய்யவும்:',
                  )}
                </p>
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-green-700"
                >
                  <MessageCircle className="h-5 w-5" />
                  {pickText(langMode, 'Send Order on WhatsApp', 'வாட்ஸ்அப்பில் ஆர்டர் அனுப்பவும்')}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-4 w-full rounded-xl border border-slate-300 bg-white py-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              {pickText(langMode, 'Back to Store', 'கடைக்குத் திரும்பவும்')}
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <ShoppingBag className="h-12 w-12 text-slate-300" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">
              {pickText(langMode, 'Your order bag is empty', 'உங்கள் ஆர்டர் பை காலியாக உள்ளது')}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {pickText(
                langMode,
                'Add Phenoil, Soap Oil, Acid, Bleaching Powder, or Bleaching Water.',
                'பினாயில், சோப் ஆயில், ஆசிட், பிளீச்சிங் பவுடர் அல்லது பிளீச்சிங் வாட்டர் சேர்க்கவும்.',
              )}
            </p>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Items */}
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.variant.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.nameEn}
                      className="h-14 w-14 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                    />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-900">
                        {pickText(langMode, item.product.nameEn, item.product.nameTa)}
                      </p>
                      <p className="text-[11px] font-medium text-emerald-700">
                        {pickText(langMode, item.variant.labelEn, item.variant.labelTa)} · ₹
                        {item.variant.price}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.variant.id, -1)}
                            className="p-1 text-slate-600 hover:text-slate-900"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[24px] text-center text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.variant.id, 1)}
                            className="p-1 text-slate-600 hover:text-slate-900"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="ml-auto text-xs font-extrabold text-slate-900">
                          ₹{item.variant.price * item.quantity}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.product.id, item.variant.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Delivery / Pickup Zone */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Truck className="h-4 w-4 text-emerald-700" />
                  {pickText(
                    langMode,
                    'Select Pickup or Attur Delivery Area *',
                    'வீட்டில் பெற / ஆத்தூர் டெலிவரி பகுதியைத் தேர்ந்தெடுக்கவும் *',
                  )}
                </p>

                <select
                  value={activeZone?.id ?? ''}
                  onChange={(e) => setDeliveryZoneId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {pickText(langMode, z.nameEn, z.nameTa)} (
                      {z.fee === 0 ? 'FREE' : `₹${z.fee}`})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                  <Clock className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    {pickText(langMode, 'Stock-Based ETA', 'கையிருப்பு டெலிவரி நேரம்')}:{' '}
                    <strong>{liveEtaText}</strong>
                  </span>
                </div>
              </div>

              {/* Customer Info */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {pickText(langMode, 'Your Name *', 'உங்கள் பெயர் *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={pickText(langMode, 'Enter full name', 'முழு பெயர்')}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {pickText(langMode, 'Mobile / WhatsApp Number *', 'மொபைல் / வாட்ஸ்அப் எண் *')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="98765 43210"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                {activeZone?.id !== 'home-pickup' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {pickText(
                        langMode,
                        'Street / Landmark in Attur *',
                        'ஆத்தூர் தெரு / அடையாளம் *',
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder={pickText(
                        langMode,
                        'Door no, street, or near Attur bus stand / Kootroad...',
                        'கதவு எண், தெரு அல்லது ஆத்தூர் பேருந்து நிலையம் அருகில்...',
                      )}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {pickText(langMode, 'Notes (Optional)', 'குறிப்பு (விருப்பம்)')}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={pickText(
                      langMode,
                      'Preferred delivery time, call before coming...',
                      'வர வேண்டிய நேரம், வருவதற்கு முன் அழைக்கவும்...',
                    )}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Footer totals + Place Order */}
            <div className="border-t border-slate-200 bg-white p-5">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>{pickText(langMode, 'Items Subtotal', 'பொருட்கள் தொகை')}</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{pickText(langMode, 'Delivery Fee', 'டெலிவரி கட்டணம்')}</span>
                  <span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-slate-900">
                  <span>{pickText(langMode, 'Total Payable', 'மொத்த தொகை')}</span>
                  <span>₹{totalAmount}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-green-700 disabled:opacity-50"
              >
                <MessageCircle className="h-4 w-4" />
                {submitting
                  ? pickText(langMode, 'Placing Order...', 'ஆர்டர் பதிவாகிறது...')
                  : pickText(
                      langMode,
                      UI_TEXT.placeOrderWhatsapp.en,
                      UI_TEXT.placeOrderWhatsapp.ta,
                    )}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
