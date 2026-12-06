import {
  Bot,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  Mic,
  MicOff,
  PackageCheck,
  Search,
  Settings,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { AppUser, LanguageMode, StoreSettings } from '../types';

interface HeaderProps {
  settings: StoreSettings | null;
  langMode: LanguageMode;
  onChangeLangMode: (mode: LanguageMode) => void;
  search: string;
  onSearchChange: (val: string) => void;
  isListening: boolean;
  onToggleVoice: () => void;
  cartCount: number;
  currentUser: AppUser | null;
  onOpenLoginPage: () => void;
  onLogout: () => void;
  onOpenMyOrders: () => void;
  onOpenCart: () => void;
  onOpenAssistant: () => void;
  onOpenAdmin: () => void;
}

export function Header({
  settings,
  langMode,
  onChangeLangMode,
  search,
  onSearchChange,
  isListening,
  onToggleVoice,
  cartCount,
  currentUser,
  onOpenLoginPage,
  onLogout,
  onOpenMyOrders,
  onOpenCart,
  onOpenAssistant,
  onOpenAdmin,
}: HeaderProps) {
  const brandTitle = settings
    ? pickText(langMode, settings.brandNameEn, settings.brandNameTa)
    : 'Attur Home Care Chemicals';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Top Home-Supply Notice */}
      <div className="bg-emerald-800 px-3 py-1.5 text-center text-xs font-medium text-emerald-50">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-200" />
          {pickText(langMode, UI_TEXT.homeSupplyBadge.en, UI_TEXT.homeSupplyBadge.ta)} · Attur
          Bus Stand &amp; Rasipuram Kootroad Delivery
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-lg font-extrabold text-white shadow-xs">
            AH
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-slate-900 sm:text-lg">
              {brandTitle}
            </h1>
            <p className="text-[11px] font-medium text-emerald-700">
              {pickText(langMode, 'Direct from Home · Attur', 'வீட்டிலிருந்தே நேரடி விற்பனை · ஆத்தூர்')}
            </p>
          </div>
        </div>

        {/* Search + Voice Bar (accessible & prominent for all users) */}
        <div className="order-3 flex w-full items-center gap-2 lg:order-2 lg:w-auto lg:flex-1 lg:max-w-md lg:px-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={pickText(
                langMode,
                UI_TEXT.searchPlaceholder.en,
                UI_TEXT.searchPlaceholder.ta,
              )}
              className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleVoice}
            title={pickText(langMode, UI_TEXT.voiceButton.en, UI_TEXT.voiceButton.ta)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
              isListening
                ? 'voice-pulse bg-emerald-600 text-white'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span className="hidden sm:inline">
              {isListening
                ? pickText(langMode, 'Stop', 'நிறுத்து')
                : pickText(langMode, 'Voice', 'குரல்')}
            </span>
          </button>
        </div>

        {/* Right Controls: Language, AI Helper, Admin, Bag */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
          {/* Language 2-way switcher: English / Tamil */}
          <div
            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
            title="Switch Language: English / தமிழ்"
          >
            <Languages className="mx-1.5 hidden h-3.5 w-3.5 text-slate-500 sm:block" />
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'ta', label: 'தமிழ்' },
              ] as { id: LanguageMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLangMode(opt.id)}
                className={`rounded-full px-3 py-1 transition-all ${
                  langMode === opt.id
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100"
            title="AI Cleaning Assistant"
          >
            <Bot className="h-4 w-4" />
            <span className="hidden md:inline">AI</span>
          </button>

          {currentUser ? (
            <>
              <button
                type="button"
                onClick={onOpenMyOrders}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                title={pickText(langMode, 'My Orders', 'எனது ஆர்டர்கள்')}
              >
                <PackageCheck className="h-4 w-4 text-emerald-700" />
                <span className="hidden md:inline">
                  {pickText(langMode, 'My Orders', 'ஆர்டர்கள்')}
                </span>
              </button>

              <div className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 py-1 pr-1.5 pl-3 text-xs font-bold text-emerald-900">
                <User className="h-3.5 w-3.5 text-emerald-700" />
                <span className="max-w-[90px] truncate">{currentUser.name}</span>
                <button
                  type="button"
                  onClick={onLogout}
                  title={pickText(langMode, 'Logout', 'வெளியேறு')}
                  aria-label="Logout"
                  className="rounded-full p-1 text-emerald-700 hover:bg-emerald-200/70 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLoginPage}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{pickText(langMode, 'Login', 'உள்நுழைக')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            title="Owner Admin Panel"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden md:inline">
              {pickText(langMode, 'Owner', 'உரிமையாளர்')}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-800"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">
              {pickText(langMode, 'Order', 'ஆர்டர்')}
            </span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950">
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
