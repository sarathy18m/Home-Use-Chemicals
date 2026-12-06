import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Send, Star } from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { AppUser, LanguageMode, Product } from '../types';
import { apiSubmitFeedback } from '../utils/api';

interface PrivateFeedbackSectionProps {
  products: Product[];
  langMode: LanguageMode;
  currentUser: AppUser | null;
  onFeedbackSubmitted: () => void;
}

export function PrivateFeedbackSection({
  products,
  langMode,
  currentUser,
  onFeedbackSubmitted,
}: PrivateFeedbackSectionProps) {
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const data = await apiSubmitFeedback({
        customerName,
        phone,
        productId: productId || null,
        rating,
        message,
      });

      setSuccessMsg(pickText(langMode, data.messageEn, data.messageTa));
      setCustomerName('');
      setPhone('');
      setMessage('');
      onFeedbackSubmitted();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="feedback-section" className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
              <Lock className="h-3.5 w-3.5 text-emerald-700" />
              {pickText(langMode, 'Private Owner Inbox', 'உரிமையாளருக்கு மட்டும்')}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              {pickText(langMode, UI_TEXT.feedbackTitle.en, UI_TEXT.feedbackTitle.ta)}
            </h2>
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {pickText(langMode, UI_TEXT.feedbackNote.en, UI_TEXT.feedbackNote.ta)}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {pickText(langMode, 'Your Name *', 'உங்கள் பெயர் *')}
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={pickText(langMode, 'e.g. Rajesh', 'எ.கா. ராஜேஷ்')}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {pickText(langMode, 'Phone / WhatsApp (Optional)', 'தொலைபேசி எண் (விருப்பம்)')}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {pickText(langMode, 'Product (Optional)', 'பொருள் (விருப்பம்)')}
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                <option value="">
                  {pickText(langMode, 'General Store Feedback', 'பொதுவான கருத்து')}
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {pickText(langMode, p.nameEn, p.nameTa)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {pickText(langMode, 'Public Star Rating', 'பொது நட்சத்திர மதிப்பீடு')}
              </label>
              <div className="flex h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-semibold text-slate-600">{rating} / 5</span>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {pickText(langMode, 'Your Private Message to Owner *', 'உரிமையாளருக்கான தனிப்பட்ட செய்தி *')}
            </label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={pickText(
                langMode,
                'Share product quality feedback, suggestion, or delivery request (only owner sees this)...',
                'பொருளின் தரம் அல்லது டெலிவரி பற்றிய கருத்தை இங்கே எழுதவும் (உரிமையாளர் மட்டுமே பார்ப்பார்)...',
              )}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? pickText(langMode, 'Sending...', 'அனுப்புகிறது...')
              : pickText(langMode, 'Send Private Feedback', 'தனிப்பட்ட கருத்தை அனுப்பவும்')}
          </button>
        </form>
      </div>
    </section>
  );
}
