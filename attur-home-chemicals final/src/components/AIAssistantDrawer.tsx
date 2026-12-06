import { useState } from 'react';
import { Bot, Mic, Plus, Send, Volume2, X } from 'lucide-react';
import { pickText, UI_TEXT } from '../i18n';
import { LanguageMode, Product, ProductVariant, StoreSettings } from '../types';
import { parseVoiceCommand, speakText } from '../utils/voice';

interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  settings: StoreSettings | null;
  langMode: LanguageMode;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  recommendedProduct?: Product;
}

const QUICK_PROMPTS = [
  {
    en: 'Show all 5 product prices',
    ta: '5 பொருட்களின் விலை என்ன?',
  },
  {
    en: 'Can I mix Acid and Bleaching?',
    ta: 'ஆசிட் மற்றும் பிளீச்சிங் கலக்கலாமா?',
  },
  {
    en: 'Where is your shop / pickup address?',
    ta: 'உங்கள் கடை / வீட்டு முகவரி எங்கே?',
  },
  {
    en: 'Which is best for floor cleaning?',
    ta: 'தரை துடைக்க எது சிறந்தது?',
  },
];

export function AIAssistantDrawer({
  isOpen,
  onClose,
  products,
  settings,
  langMode,
  onAddToCart,
}: AIAssistantDrawerProps) {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: pickText(
        langMode,
        'Vanakkam! Ask me in English or Tamil about Phenoil (₹50), Soap Oil (₹50), Acid (₹60), Bleaching Water (₹50), Bleaching Powder (0.5kg ₹30), or Attur delivery.',
        'வணக்கம்! பினாயில் (₹50), சோப் ஆயில் (₹50), ஆசிட் (₹60), பிளீச்சிங் வாட்டர் (₹50), பிளீச்சிங் பவுடர் (0.5kg ₹30) மற்றும் ஆத்தூர் டெலிவரி பற்றி என்னிடம் கேட்கலாம்.',
      ),
    },
  ]);

  if (!isOpen) return null;

  const generateReply = (query: string): { text: string; recommendedProduct?: Product } => {
    const q = query.toLowerCase();

    // Price list query
    if (q.includes('price') || q.includes('all') || q.includes('விலை') || q.includes('என்ன')) {
      const listText = products
        .map((p) => {
          const v = p.variants[0];
          const name = pickText(langMode, p.nameEn, p.nameTa);
          const pack = v ? pickText(langMode, v.labelEn, v.labelTa) : '';
          return `${name} (${pack}): ₹${v?.price ?? '-'}`;
        })
        .join(' | ');
      return {
        text: listText,
      };
    }

    // Safety question: Acid + Bleaching
    if (
      (q.includes('mix') || q.includes('கலக்க')) &&
      (q.includes('acid') || q.includes('bleach') || q.includes('ஆசிட்') || q.includes('பிளீச்சிங்'))
    ) {
      return {
        text: pickText(
          langMode,
          'NEVER mix Acid with Bleaching Powder or Bleaching Water! Mixing them releases toxic gas. Use Acid separately for toilet/tile stains and Bleaching Powder/Water separately for sanitizing.',
          'எச்சரிக்கை: ஆசிட் உடன் பிளீச்சிங் பவுடர் அல்லது பிளீச்சிங் வாட்டரை ஒருபோதும் கலக்காதீர்கள்! அது நச்சு வாயுவை உருவாக்கும். தனித்தனியாகப் பயன்படுத்தவும்.',
        ),
      };
    }

    // Location / No Shop / Delivery inquiry
    if (
      q.includes('shop') ||
      q.includes('address') ||
      q.includes('location') ||
      q.includes('delivery') ||
      q.includes('attur') ||
      q.includes('rasipuram') ||
      q.includes('கடை') ||
      q.includes('முகவரி') ||
      q.includes('டெலிவரி') ||
      q.includes('ஆத்தூர்')
    ) {
      const addr = settings
        ? pickText(langMode, settings.pickupAddressEn, settings.pickupAddressTa)
        : 'Attur Home Location';
      return {
        text: pickText(
          langMode,
          `We do NOT have a separate commercial shop — we supply directly from our home in Attur (${addr}). Delivery is available to Attur Bus Stand, Attur to Rasipuram Kootroad, and other places in Attur.`,
          `எங்களுக்கு தனி கடை கிடையாது — ஆத்தூரில் உள்ள எங்கள் வீட்டிலிருந்தே (${addr}) நேரடியாக விற்பனை செய்கிறோம். ஆத்தூர் பேருந்து நிலையம், ஆத்தூர்-ராசிபுரம் கூட்ரோடு மற்றும் ஆத்தூர் பகுதிகளுக்கு டெலிவரி உண்டு.`,
        ),
      };
    }

    // Match product by voice/keyword helper
    const voiceMatch = parseVoiceCommand(query, products);
    if (voiceMatch.matchedProduct) {
      const p = voiceMatch.matchedProduct;
      const v = voiceMatch.matchedVariant ?? p.variants[0];
      const stockInfo =
        p.stockStatus === 'out_of_stock'
          ? pickText(langMode, 'Currently out of stock.', 'தற்போது கையிருப்பு இல்லை.')
          : pickText(
              langMode,
              `In stock! Delivery in ${p.deliveryDaysInStock}.`,
              `கையிருப்பில் உள்ளது! ${p.deliveryDaysInStock} நாட்களில் டெலிவரி.`,
            );

      return {
        text: pickText(
          langMode,
          `${p.nameEn} (${v?.labelEn ?? ''}) — ₹${v?.price ?? ''}. ${p.usageEn} ${stockInfo}`,
          `${p.nameTa} (${v?.labelTa ?? ''}) — ₹${v?.price ?? ''}. ${p.usageTa} ${stockInfo}`,
        ),
        recommendedProduct: p,
      };
    }

    // Floor / Bathroom intents
    if (q.includes('floor') || q.includes('mop') || q.includes('தரை')) {
      const p = products.find((x) => x.id === 'chem-phenoil');
      return {
        text: pickText(
          langMode,
          'For daily floor mopping and germ protection, our Phenoil (1 Litre — ₹50) is best. Mix 20–30ml in half a bucket of water.',
          'தினசரி தரை துடைக்க எங்கள் பினாயில் (1 லிட்டர் — ₹50) சிறந்தது. அரை வாளி தண்ணீரில் 20–30 மி.லி கலந்து பயன்படுத்தவும்.',
        ),
        recommendedProduct: p,
      };
    }

    return {
      text: pickText(
        langMode,
        'Ask me about Phenoil (₹50), Soap Oil (₹50), Acid (₹60), Bleaching Water (₹50), Bleaching Powder (0.5kg ₹30), safety tips, or Attur delivery!',
        'பினாயில் (₹50), சோப் ஆயில் (₹50), ஆசிட் (₹60), பிளீச்சிங் வாட்டர் (₹50), பிளீச்சிங் பவுடர் (0.5kg ₹30), அல்லது ஆத்தூர் டெலிவரி பற்றி கேளுங்கள்!',
      ),
    };
  };

  const handleSend = (customQuery?: string) => {
    const query = (customQuery ?? input).trim();
    if (!query) return;

    const userMsg: ChatMessage = { id: `${Date.now()}-u`, role: 'user', text: query };
    const reply = generateReply(query);
    const botMsg: ChatMessage = {
      id: `${Date.now()}-b`,
      role: 'assistant',
      text: reply.text,
      recommendedProduct: reply.recommendedProduct,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!customQuery) setInput('');
  };

  const handleVoiceInput = () => {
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
      handleSend('Show all 5 product prices');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = langMode === 'ta' ? 'ta-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: SpeechRecognitionEvent) => {
      const text = event.results[0]?.[0]?.transcript || '';
      setListening(false);
      if (text) handleSend(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-indigo-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-indigo-200" />
            <div>
              <h2 className="text-sm font-bold">
                {pickText(langMode, UI_TEXT.aiAssistantTitle.en, UI_TEXT.aiAssistantTitle.ta)}
              </h2>
              <p className="text-[11px] text-indigo-200">
                {pickText(langMode, 'English & தமிழ் Voice + Text Support', 'தமிழ் & ஆங்கிலம் குரல் உதவி')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="rounded-full p-1.5 text-indigo-200 hover:bg-indigo-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-xs ${
                  msg.role === 'user'
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                <p>{msg.text}</p>
                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakText(msg.text, langMode === 'ta' ? 'ta-IN' : 'en-IN')}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline"
                  >
                    <Volume2 className="h-3 w-3" />
                    {pickText(langMode, 'Read aloud', 'கேட்கவும்')}
                  </button>
                )}
              </div>

              {msg.recommendedProduct && (
                <div className="mt-2 flex w-[86%] items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={msg.recommendedProduct.image}
                      alt={msg.recommendedProduct.nameEn}
                      className="h-10 w-10 rounded-lg bg-white object-contain p-1"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {pickText(
                          langMode,
                          msg.recommendedProduct.nameEn,
                          msg.recommendedProduct.nameTa,
                        )}
                      </p>
                      <p className="text-[11px] text-emerald-800">
                        {msg.recommendedProduct.variants[0]?.labelEn} — ₹
                        {msg.recommendedProduct.variants[0]?.price}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={msg.recommendedProduct.stockStatus === 'out_of_stock'}
                    onClick={() => {
                      const v = msg.recommendedProduct?.variants[0];
                      if (msg.recommendedProduct && v) {
                        onAddToCart(msg.recommendedProduct, v);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:bg-slate-300"
                  >
                    <Plus className="h-3 w-3" />
                    {pickText(langMode, 'Add', 'சேர்')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick prompts */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2">
          {QUICK_PROMPTS.map((qp) => {
            const label = pickText(langMode, qp.en, qp.ta);
            return (
              <button
                key={qp.en}
                type="button"
                onClick={() => handleSend(label)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50"
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            title="Speak to AI Assistant"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
              listening
                ? 'voice-pulse bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            <Mic className="h-4 w-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={pickText(
              langMode,
              'Ask anything in English or Tamil...',
              'தமிழ் அல்லது ஆங்கிலத்தில் கேளுங்கள்...',
            )}
            className="flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white hover:bg-indigo-800"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
