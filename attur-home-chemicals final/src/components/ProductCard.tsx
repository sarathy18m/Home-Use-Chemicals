import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Plus,
  ShoppingBag,
  Star,
  Volume2,
} from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { LanguageMode, Product, ProductVariant } from '../types';
import { speakProductSummary } from '../utils/voice';

interface ProductCardProps {
  product: Product;
  langMode: LanguageMode;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
  onRateProduct: (productId: string, rating: number) => Promise<void>;
  onOpenDetail: (product: Product) => void;
}

export function ProductCard({
  product,
  langMode,
  onAddToCart,
  onRateProduct,
  onOpenDetail,
}: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? '',
  );
  const [addedFlash, setAddedFlash] = useState(false);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [ratedDone, setRatedDone] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  if (!activeVariant) return null;

  const isUnavailable = product.stockStatus === 'out_of_stock' || activeVariant.stockCount <= 0;
  const isLowStock =
    !isUnavailable && (product.stockStatus === 'low_stock' || activeVariant.stockCount <= 5);

  const stockBadge = isUnavailable
    ? {
        label: pickText(langMode, UI_TEXT.outOfStock.en, UI_TEXT.outOfStock.ta),
        classes: 'bg-rose-100 text-rose-800 border-rose-200',
      }
    : isLowStock
      ? {
          label: pickText(langMode, UI_TEXT.lowStock.en, UI_TEXT.lowStock.ta),
          classes: 'bg-amber-100 text-amber-900 border-amber-200',
        }
      : {
          label: pickText(langMode, UI_TEXT.inStock.en, UI_TEXT.inStock.ta),
          classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        };

  const etaText =
    product.stockStatus === 'low_stock'
      ? product.deliveryDaysLowStock
      : product.deliveryDaysInStock;

  const handleAdd = () => {
    if (isUnavailable) return;
    onAddToCart(product, activeVariant);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1200);
  };

  const handleStarClick = async (star: number) => {
    await onRateProduct(product.id, star);
    setRatedDone(true);
    window.setTimeout(() => setRatedDone(false), 1800);
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:border-emerald-300 hover:shadow-md">
      {/* Image + Quick Voice Listen */}
      <div className="relative bg-slate-50 p-4">
        <div
          onClick={() => onOpenDetail(product)}
          className="mx-auto flex h-44 w-full cursor-pointer items-center justify-center"
        >
          <img
            src={product.image}
            alt={product.nameEn}
            className="h-40 w-40 object-contain transition-transform duration-300 hover:scale-105"
          />
        </div>

        {/* Stock Pill */}
        <span
          className={`absolute top-3 left-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stockBadge.classes}`}
        >
          {stockBadge.label}
        </span>

        {/* Listen Button for Non-Readers */}
        <button
          type="button"
          onClick={() => speakProductSummary(product, activeVariant, langMode)}
          title={pickText(langMode, UI_TEXT.listenProduct.en, UI_TEXT.listenProduct.ta)}
          className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs transition-colors hover:border-emerald-500 hover:text-emerald-800"
        >
          <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
          <span>{pickText(langMode, 'Listen', 'கேள்')}</span>
        </button>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-700 uppercase">
            <span>{pickText(langMode, product.categoryEn, product.categoryTa)}</span>
            <span className="inline-flex items-center gap-1 text-slate-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {product.averageRating.toFixed(1)} ({product.ratingCount})
            </span>
          </div>

          <h3
            onClick={() => onOpenDetail(product)}
            className="mt-1 cursor-pointer text-base font-bold text-slate-900 hover:text-emerald-800"
          >
            {pickText(langMode, product.nameEn, product.nameTa)}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {pickText(langMode, product.descriptionEn, product.descriptionTa)}
          </p>

          {/* Pack Size Selector (500ml / 1L / 5L / 20L) */}
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-semibold text-slate-500 uppercase">
              {pickText(langMode, 'Select Size / Litre', 'அளவு தேர்வு')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((variant) => {
                const active = variant.id === activeVariant.id;
                const variantOut = variant.stockCount <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : variantOut
                          ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {pickText(langMode, variant.labelEn, variant.labelTa)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Safety warning highlight for Acid / Bleaching */}
          {(product.id === 'chem-acid' ||
            product.id === 'chem-bleaching-powder' ||
            product.id === 'chem-bleaching-water') && (
            <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span className="line-clamp-2">
                {pickText(langMode, product.safetyNoteEn, product.safetyNoteTa)}
              </span>
            </div>
          )}
        </div>

        {/* Price, Stock ETA, Public Rating Tap, Add Button */}
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-slate-900">
                  ₹{activeVariant.price}
                </span>
                {activeVariant.originalPrice && activeVariant.originalPrice > activeVariant.price && (
                  <span className="text-xs text-slate-400 line-through">
                    ₹{activeVariant.originalPrice}
                  </span>
                )}
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Clock className="h-3 w-3 text-emerald-700" />
                {isUnavailable
                  ? pickText(langMode, 'Restocking soon', 'விரைவில் வரும்')
                  : `${pickText(langMode, 'Delivery', 'டெலிவரி')}: ${etaText} (${activeVariant.stockCount} left)`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetail(product)}
              className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
            >
              {pickText(langMode, 'Specs', 'விவரம்')}
            </button>
          </div>

          {/* Interactive Public Star Rating */}
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span className="text-[11px] font-medium text-slate-600">
              {ratedDone
                ? pickText(langMode, 'Thanks for rating!', 'மதிப்பீட்டிற்கு நன்றி!')
                : pickText(langMode, 'Rate product:', 'மதிப்பீடு:')}
            </span>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(null)}
                  onClick={() => handleStarClick(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      (hoveredStar ?? Math.round(product.averageRating)) >= star
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={handleAdd}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
              isUnavailable
                ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                : addedFlash
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-emerald-700 active:scale-[0.98]'
            }`}
          >
            {addedFlash ? (
              <>
                <Check className="h-4 w-4" />
                {pickText(langMode, 'Added!', 'சேர்க்கப்பட்டது!')}
              </>
            ) : (
              <>
                {isUnavailable ? <ShoppingBag className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isUnavailable
                  ? pickText(langMode, UI_TEXT.outOfStock.en, UI_TEXT.outOfStock.ta)
                  : pickText(langMode, UI_TEXT.addToCart.en, UI_TEXT.addToCart.ta)}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
