import { useState } from 'react';
import {
  Languages,
  Lock,
  LogIn,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { pickText } from '../i18n';
import { AppUser, LanguageMode, StoreSettings } from '../types';
import { apiLoginUser, apiRegisterUser } from '../utils/api';
import { speakText } from '../utils/voice';

interface UserLoginPageProps {
  langMode: LanguageMode;
  onChangeLangMode: (mode: LanguageMode) => void;
  settings: StoreSettings | null;
  onSuccess: (user: AppUser) => void;
  onOpenAdmin: () => void;
}

export function UserLoginPage({
  langMode,
  onChangeLangMode,
  settings,
  onSuccess,
  onOpenAdmin,
}: UserLoginPageProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const brandName = settings
    ? pickText(langMode, settings.brandNameEn, settings.brandNameTa)
    : 'Attur Home Care Chemicals';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const user =
        mode === 'register'
          ? await apiRegisterUser({ name, phone, password })
          : await apiLoginUser({ phone, password });
      onSuccess(user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-emerald-50 via-slate-50 to-sky-50">
      {/* Clean Login Gate Top Bar */}
      <header className="border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-sm font-extrabold text-white">
              AH
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 sm:text-base">{brandName}</h1>
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <MapPin className="h-3 w-3" />
                {pickText(
                  langMode,
                  'Direct Home Supply · Attur',
                  'வீட்டிலிருந்தே நேரடி விற்பனை · ஆத்தூர்',
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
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
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Settings className="h-3.5 w-3.5" />
              {pickText(langMode, 'Owner', 'உரிமையாளர்')}
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Login Card */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          <div className="bg-gradient-to-br from-emerald-800 to-teal-900 p-6 text-white">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-200" />
                {pickText(langMode, 'Step 1 · Customer Sign In', 'படி 1 · வாடிக்கையாளர் உள்நுழைவு')}
              </span>

              <button
                type="button"
                onClick={() =>
                  speakText(
                    langMode === 'ta'
                      ? 'வணக்கம்! கடைக்குள் செல்ல உங்கள் பெயர், மொபைல் எண் மற்றும் கடவுச்சொல்லை உள்ளிட்டு உள்நுழையவும்.'
                      : 'Welcome! Please sign up or log in with your name and mobile number to enter the store and view products.',
                    langMode === 'ta' ? 'ta-IN' : 'en-IN',
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {pickText(langMode, 'Listen', 'கேள்')}
              </button>
            </div>

            <h2 className="mt-3 text-2xl font-extrabold">
              {mode === 'register'
                ? pickText(langMode, 'Sign Up to Enter Store', 'கடைக்குள் செல்ல பதிவு செய்யுங்கள்')
                : pickText(langMode, 'Login to Enter Store', 'கடைக்குள் செல்ல உள்நுழையவும்')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100">
              {pickText(
                langMode,
                'Complete login below to view Phenoil, Soap Oil, Acid, Bleaching Powder & Bleaching Water prices and place WhatsApp orders.',
                'பினாயில், சோப் ஆயில், ஆசிட், பிளீச்சிங் பவுடர் மற்றும் பிளீச்சிங் வாட்டர் விலைகளைப் பார்க்கவும் ஆர்டர் செய்யவும் கீழே உள்நுழையவும்.',
              )}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {pickText(langMode, 'New Customer', 'புதிய வாடிக்கையாளர்')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              {pickText(langMode, 'Existing Login', 'ஏற்கனவே பதிவு')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {pickText(langMode, 'Your Full Name *', 'உங்கள் முழு பெயர் *')}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={pickText(langMode, 'e.g. Karthik S', 'எ.கா. கார்த்திக்')}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3.5 pl-9 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {pickText(langMode, 'Mobile Number *', 'மொபைல் எண் *')}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3.5 pl-9 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {pickText(langMode, 'Password / PIN *', 'கடவுச்சொல் / PIN *')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={pickText(langMode, 'Minimum 4 characters', 'குறைந்தது 4 எழுத்துக்கள்')}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3.5 pl-9 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-800 disabled:opacity-50"
            >
              {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {submitting
                ? pickText(langMode, 'Entering Store...', 'உள்ளே செல்கிறது...')
                : mode === 'login'
                  ? pickText(langMode, 'Login & Open Store', 'உள்நுழைந்து கடைக்குச் செல்லவும்')
                  : pickText(langMode, 'Create Account & Open Store', 'பதிவு செய்து கடைக்குச் செல்லவும்')}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
