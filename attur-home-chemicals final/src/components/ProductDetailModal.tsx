import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Droplets,
  Package,
  ShoppingBag,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { LanguageMode, Product, ProductVariant } from '../types';
import { speakProductSummary } from '../utils/voice';

interface ProductDetailModalProps {
  product: Product | null;
  langMode: LanguageMode;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

export function ProductDetailModal({
  product,
  langMode,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  if (!activeVariant) return null;

  const isUnavailable = product.stockStatus === 'out_of_stock' || activeVariant.stockCount <= 0;
  const deliveryEta =
    product.stockStatus === 'low_stock'
      ? product.deliveryDaysLowStock
      : product.deliveryDaysInStock;

  const handleAdd = () => {
    if (isUnavailable) return;
    onAddToCart(product, activeVariant);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-12"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Visual */}
        <div className="flex flex-col items-center justify-center bg-slate-50 p-8 md:col-span-5">
          <img
            src={product.image}
            alt={product.nameEn}
            className="h-56 w-56 object-contain"
          />
          <button
            type="button"
            onClick={() => speakProductSummary(product, activeVariant, langMode)}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 shadow-xs hover:bg-emerald-50"
          >
            <Volume2 className="h-4 w-4" />
            {pickText(langMode, 'Listen Product Details', 'பொருள் விவரத்தைக் கேட்கவும்')}
          </button>
        </div>

        {/* Right Info */}
        <div className="flex flex-col justify-between p-6 md:col-span-7">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold text-emerald-700 uppercase">
              <span>{pickText(langMode, product.categoryEn, product.categoryTa)}</span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {product.averageRating.toFixed(1)} ({product.ratingCount})
              </span>
            </div>

            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {pickText(langMode, product.nameEn, product.nameTa)}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {pickText(langMode, product.descriptionEn, product.descriptionTa)}
            </p>

            {/* Specifications: All Pack Sizes */}
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
                <Package className="h-4 w-4 text-emerald-700" />
                {pickText(langMode, UI_TEXT.specifications.en, UI_TEXT.specifications.ta)}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 ring-2 ring-emerald-600/20'
                          : 'border-slate-200 bg-white hover:border-emerald-400'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {pickText(langMode, v.labelEn, v.labelTa)}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-emerald-800">₹{v.price}</p>
                      <p className="text-[11px] text-slate-500">
                        {v.stockCount > 0
                          ? `${v.stockCount} ${pickText(langMode, 'in stock', 'உள்ளது')}`
                          : pickText(langMode, 'Out of stock', 'இல்லை')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Usage & Safety */}
            <div className="mt-4 space-y-2.5">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Droplets className="h-3.5 w-3.5 text-sky-600" />
                  {pickText(langMode, UI_TEXT.usageGuide.en, UI_TEXT.usageGuide.ta)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {pickText(langMode, product.usageEn, product.usageTa)}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                  {pickText(langMode, UI_TEXT.safetyWarning.en, UI_TEXT.safetyWarning.ta)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  {pickText(langMode, product.safetyNoteEn, product.safetyNoteTa)}
                </p>
              </div>
            </div>
          </div>

          {/* Add to Order Footer */}
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-2xl font-extrabold text-slate-900">₹{activeVariant.price}</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5 text-emerald-700" />
                {isUnavailable
                  ? pickText(langMode, 'Currently unavailable', 'தற்போது கையிருப்பு இல்லை')
                  : `${pickText(langMode, 'Est. Delivery', 'டெலிவரி')}: ${deliveryEta}`}
              </p>
            </div>

            <button
              type="button"
              disabled={isUnavailable}
              onClick={handleAdd}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-all ${
                isUnavailable
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {added
                ? pickText(langMode, 'Added to Order!', 'ஆர்டரில் சேர்க்கப்பட்டது!')
                : pickText(langMode, UI_TEXT.addToCart.en, UI_TEXT.addToCart.ta)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
