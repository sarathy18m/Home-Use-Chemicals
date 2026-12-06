import { useEffect, useState } from 'react';
import { Clock, ExternalLink, MessageCircle, PackageCheck, X } from 'lucide-react';
import { pickText } from '../i18n';
import { AdminOrderItem, AppUser, LanguageMode } from '../types';
import { apiGetMyOrders } from '../utils/api';

interface CustomerOrdersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser | null;
  langMode: LanguageMode;
}

export function CustomerOrdersDrawer({
  isOpen,
  onClose,
  currentUser,
  langMode,
}: CustomerOrdersDrawerProps) {
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !currentUser) return;
    setLoading(true);
    apiGetMyOrders(currentUser.phone)
      .then(setOrders)
      .finally(() => setLoading(false));
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-emerald-700" />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {pickText(langMode, 'My Orders', 'எனது ஆர்டர்கள்')}
              </h2>
              {currentUser && (
                <p className="text-[11px] text-slate-500">
                  {currentUser.name} · {currentUser.phone}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {loading ? (
            <p className="text-center text-xs text-slate-500">
              {pickText(langMode, 'Loading your orders...', 'ஆர்டர்கள் ஏற்றப்படுகிறது...')}
            </p>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <PackageCheck className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-800">
                {pickText(langMode, 'No orders placed yet', 'இதுவரை ஆர்டர் எதுவும் இல்லை')}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {pickText(
                  langMode,
                  'Your placed chemical orders and delivery ETAs will appear here.',
                  'நீங்கள் செய்யும் ஆர்டர்கள் மற்றும் டெலிவரி விவரங்கள் இங்கே தெரியும்.',
                )}
              </p>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900">{ord.orderCode}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      ord.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ord.status === 'confirmed'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {ord.status}
                  </span>
                </div>

                <p className="mt-1 text-[11px] text-slate-500">
                  {new Date(ord.createdAt).toLocaleString()} · {ord.deliveryZoneLabel}
                </p>

                <div className="mt-2.5 space-y-1 border-t border-slate-100 pt-2">
                  {ord.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-700">
                      <span>
                        {pickText(langMode, item.nameEn, item.nameTa)} (
                        {pickText(langMode, item.labelEn, item.labelTa)}) × {item.quantity}
                      </span>
                      <span className="font-bold">₹{item.lineTotal}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                    <Clock className="h-3.5 w-3.5" />
                    {pickText(langMode, ord.estimatedDeliveryEn, ord.estimatedDeliveryTa)}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">₹{ord.totalAmount}</span>
                </div>

                {ord.whatsappUrl && (
                  <a
                    href={ord.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2 text-xs font-bold text-white hover:bg-green-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {pickText(langMode, 'View / Resend on WhatsApp', 'வாட்ஸ்அப்பில் பார்க்க')}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
