import { LanguageMode, Product, ProductVariant } from '../types';

export function speakText(text: string, lang: 'en-IN' | 'ta-IN' = 'en-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.94;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}

export function speakProductSummary(product: Product, variant: ProductVariant, mode: LanguageMode) {
  const stockEn =
    product.stockStatus === 'in_stock'
      ? `In stock, delivery in ${product.deliveryDaysInStock}`
      : product.stockStatus === 'low_stock'
        ? `Limited stock, delivery in ${product.deliveryDaysLowStock}`
        : 'Currently out of stock';

  const stockTa =
    product.stockStatus === 'in_stock'
      ? `கையிருப்பில் உள்ளது, ${product.deliveryDaysInStock} நாட்களில் டெலிவரி`
      : product.stockStatus === 'low_stock'
        ? `குறைந்த கையிருப்பு, ${product.deliveryDaysLowStock} நாட்களில் டெலிவரி`
        : 'தற்போது கையிருப்பு இல்லை';

  if (mode === 'ta') {
    speakText(`${product.nameTa}. அளவு ${variant.labelTa}. விலை ${variant.price} ரூபாய். ${stockTa}.`, 'ta-IN');
  } else {
    speakText(`${product.nameEn}. Pack size ${variant.labelEn}. Price ${variant.price} rupees. ${stockEn}.`, 'en-IN');
  }
}

export interface VoiceMatchResult {
  searchTerm: string;
  matchedProduct: Product | null;
  matchedVariant: ProductVariant | null;
  shouldAdd: boolean;
}

const KEYWORD_RULES: { keywords: string[]; productId: string; searchTerm: string }[] = [
  {
    keywords: ['bleaching water', 'bleach water', 'liquid bleach', 'பிளீச்சிங் வாட்டர்', 'பிளீச்சிங் தண்ணீர்'],
    productId: 'chem-bleaching-water',
    searchTerm: 'Bleaching Water',
  },
  {
    keywords: ['bleaching powder', 'bleaching', 'bleach', 'powder', 'பிளீச்சிங் பவுடர்', 'பிளீச்சிங்', 'பவுடர்'],
    productId: 'chem-bleaching-powder',
    searchTerm: 'Bleaching Powder',
  },
  {
    keywords: ['phenoil', 'phenyl', 'phenol', 'pinail', 'பினாயில்', 'பினோயில்', 'தரை'],
    productId: 'chem-phenoil',
    searchTerm: 'Phenoil',
  },
  {
    keywords: ['soap', 'soapoil', 'soap oil', 'dish', 'சோப்', 'சோப் ஆயில்', 'பாத்திரம்'],
    productId: 'chem-soap-oil',
    searchTerm: 'Soap Oil',
  },
  {
    keywords: ['acid', 'toilet', 'tile', 'ஆசிட்', 'பாத்ரூம்', 'கழிவறை', 'டைல்ஸ்'],
    productId: 'chem-acid',
    searchTerm: 'Acid',
  },
];

export function parseVoiceCommand(transcript: string, products: Product[]): VoiceMatchResult {
  const lower = transcript.toLowerCase().trim();
  let matchedProduct: Product | null = null;
  let searchTerm = transcript.trim();

  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      matchedProduct = products.find((p) => p.id === rule.productId) ?? null;
      searchTerm = matchedProduct ? matchedProduct.nameEn : rule.searchTerm;
      break;
    }
  }

  if (!matchedProduct) {
    matchedProduct =
      products.find(
        (p) =>
          p.nameEn.toLowerCase().includes(lower) ||
          p.nameTa.toLowerCase().includes(lower),
      ) ?? null;
  }

  const matchedVariant = matchedProduct?.variants[0] ?? null;

  const shouldAdd =
    Boolean(matchedProduct) &&
    ['add', 'order', 'buy', 'want', 'need', 'சேர்', 'ஆர்டர்', 'வேணும்', 'வேண்டும்', 'வாங்க'].some(
      (kw) => lower.includes(kw),
    );

  return {
    searchTerm,
    matchedProduct,
    matchedVariant,
    shouldAdd,
  };
}
