import { Home, MapPin, MessageCircle, Navigation, PhoneCall, Truck } from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { LanguageMode, StoreSettings } from '../types';

interface LocationDeliverySectionProps {
  settings: StoreSettings | null;
  langMode: LanguageMode;
}

export function LocationDeliverySection({ settings, langMode }: LocationDeliverySectionProps) {
  if (!settings) return null;

  const cleanPhone = settings.whatsappNumber.replace(/[^\d]/g, '');
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.mapQuery)}`;

  return (
    <section id="delivery-section" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Home Supply & No Retail Shop Notice */}
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-900 to-teal-900 p-6 text-white shadow-sm lg:col-span-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-100">
            <Home className="h-3.5 w-3.5" />
            {pickText(langMode, 'No Commercial Shop — Direct From Home', 'தனி கடை இல்லை — வீட்டிலிருந்தே நேரடி விற்பனை')}
          </div>

          <h2 className="mt-4 text-2xl font-extrabold">
            {pickText(langMode, 'Buy Directly at Our Home Location', 'எங்கள் வீட்டு முகவரியில் நேரில் வாங்குங்கள்')}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-emerald-100">
            {pickText(langMode, settings.noShopNoticeEn, settings.noShopNoticeTa)}
          </p>

          <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="flex items-start gap-2 text-sm font-semibold text-white">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{pickText(langMode, settings.pickupAddressEn, settings.pickupAddressTa)}</span>
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-950 transition-colors hover:bg-emerald-50"
            >
              <Navigation className="h-4 w-4" />
              {pickText(langMode, 'Open Home Location in Maps', 'வரைபடத்தில் வீட்டு முகவரி')}
            </a>

            <a
              href={`https://wa.me/${cleanPhone}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-emerald-700/60 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              {pickText(langMode, 'Chat on WhatsApp', 'வாட்ஸ்அப்பில் பேசவும்')}
            </a>

            <a
              href={`tel:+${cleanPhone}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <PhoneCall className="h-4 w-4" />
              {pickText(langMode, 'Call Owner', 'அழைக்கவும்')}
            </a>
          </div>
        </div>

        {/* Right: Attur Delivery Zones */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6 sm:p-8">
          <div className="flex items-center gap-2 text-emerald-700">
            <Truck className="h-5 w-5" />
            <h2 className="text-xl font-extrabold text-slate-900">
              {pickText(langMode, UI_TEXT.deliveryAreasTitle.en, UI_TEXT.deliveryAreasTitle.ta)}
            </h2>
          </div>

          <p className="mt-1.5 text-xs text-slate-600">
            {pickText(
              langMode,
              'Delivery time is automatically decided based on live product stock availability.',
              'பொருட்களின் கையிருப்பைப் பொறுத்து டெலிவரி நாட்கள் தானாக கணக்கிடப்படும்.',
            )}
          </p>

          <div className="mt-5 space-y-3">
            {settings.deliveryZones.map((zone) => (
              <div
                key={zone.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {pickText(langMode, zone.nameEn, zone.nameTa)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {pickText(langMode, zone.etaInStockEn, zone.etaInStockTa)}
                  </p>
                </div>
                <span
                  className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    zone.fee === 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {zone.fee === 0
                    ? pickText(langMode, 'FREE', 'இலவசம்')
                    : `₹${zone.fee} ${pickText(langMode, 'Delivery', 'டெலிவரி')}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
