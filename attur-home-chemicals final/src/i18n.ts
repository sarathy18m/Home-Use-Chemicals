import { LanguageMode } from './types';

export function pickText(mode: LanguageMode, en: string, ta: string): string {
  return mode === 'ta' ? ta : en;
}

export const UI_TEXT = {
  homeSupplyBadge: {
    en: 'Direct Home Supply · No Retail Shop',
    ta: 'வீட்டிலிருந்தே நேரடி விற்பனை · தனி கடை இல்லை',
  },
  heroTitle: {
    en: 'Pure Home-Use Cleaning Chemicals',
    ta: 'வீட்டு உபயோக சுத்திகரிப்பு கெமிக்கல்கள்',
  },
  heroSubtitle: {
    en: 'Phenoil (1L ₹50), Soap Oil (1L ₹50), Acid (1L ₹60), Bleaching Water (1L ₹50) & Bleaching Powder (0.5kg ₹30) — direct from our home in Attur.',
    ta: 'பினாயில் (1L ₹50), சோப் ஆயில் (1L ₹50), ஆசிட் (1L ₹60), பிளீச்சிங் வாட்டர் (1L ₹50) & பிளீச்சிங் பவுடர் (0.5kg ₹30) — ஆத்தூர் எங்கள் வீட்டிலிருந்தே நேரடியாக.',
  },
  voiceButton: {
    en: 'Speak to Search / Order',
    ta: 'பேசி தேடுங்கள் / ஆர்டர் செய்யுங்கள்',
  },
  listeningLabel: {
    en: 'Listening... Say product name (e.g. "Phenoil" or "Bleaching Powder")',
    ta: 'கேட்கிறேன்... பொருளின் பெயரைச் சொல்லுங்கள் (எ.கா. "பினாயில்" அல்லது "ஆசிட்")',
  },
  searchPlaceholder: {
    en: 'Search phenoil, soap oil, acid, bleaching...',
    ta: 'பினாயில், சோப் ஆயில், ஆசிட், பிளீச்சிங்...',
  },
  allCategories: {
    en: 'All Products',
    ta: 'அனைத்து பொருட்கள்',
  },
  inStock: {
    en: 'In Stock',
    ta: 'கையிருப்பில் உள்ளது',
  },
  lowStock: {
    en: 'Limited Stock',
    ta: 'குறைந்த கையிருப்பு',
  },
  outOfStock: {
    en: 'Out of Stock',
    ta: 'கையிருப்பு இல்லை',
  },
  addToCart: {
    en: 'Add to Order',
    ta: 'ஆர்டரில் சேர்க்கவும்',
  },
  listenProduct: {
    en: 'Listen',
    ta: 'கேட்கவும்',
  },
  specifications: {
    en: 'Pack Size & Specifications',
    ta: 'அளவு மற்றும் விவரங்கள்',
  },
  usageGuide: {
    en: 'How to Use',
    ta: 'பயன்படுத்தும் முறை',
  },
  safetyWarning: {
    en: 'Safety Note',
    ta: 'பாதுகாப்பு குறிப்பு',
  },
  deliveryAreasTitle: {
    en: 'Attur Local Delivery & Home Pickup',
    ta: 'ஆத்தூர் உள்ளூர் டெலிவரி & வீட்டில் நேரில் வாங்குதல்',
  },
  feedbackTitle: {
    en: 'Send Private Feedback to Owner',
    ta: 'உரிமையாளருக்கு மட்டும் தனிப்பட்ட கருத்து அனுப்பவும்',
  },
  feedbackNote: {
    en: 'Star ratings are visible to everyone. Your written feedback message is private and visible ONLY to the owner.',
    ta: 'நட்சத்திர மதிப்பீடு அனைவருக்கும் தெரியும். உங்கள் எழுத்துப்பூர்வ கருத்து உரிமையாளருக்கு மட்டுமே தெரியும்.',
  },
  cartTitle: {
    en: 'Your Order Bag',
    ta: 'உங்கள் ஆர்டர் பை',
  },
  placeOrderWhatsapp: {
    en: 'Place Order & Send to Owner WhatsApp',
    ta: 'ஆர்டர் செய்து உரிமையாளர் வாட்ஸ்அப்பிற்கு அனுப்பவும்',
  },
  orderPlacedSuccess: {
    en: 'Order Placed Successfully!',
    ta: 'உங்கள் ஆர்டர் வெற்றிகரமாக பதிவு செய்யப்பட்டது!',
  },
  adminOwnerTitle: {
    en: 'Owner Control Panel',
    ta: 'உரிமையாளர் நிர்வாகப் பகுதி',
  },
  aiAssistantTitle: {
    en: 'Smart Cleaning Helper (AI)',
    ta: 'சுத்திகரிப்பு AI உதவியாளர்',
  },
};
