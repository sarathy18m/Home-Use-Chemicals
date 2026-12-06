export type LanguageMode = 'en' | 'ta';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ProductVariant {
  id: string;
  labelEn: string;
  labelTa: string;
  volumeMl: number;
  price: number;
  originalPrice?: number;
  stockCount: number;
}

export interface Product {
  id: string;
  nameEn: string;
  nameTa: string;
  categoryEn: string;
  categoryTa: string;
  descriptionEn: string;
  descriptionTa: string;
  usageEn: string;
  usageTa: string;
  safetyNoteEn: string;
  safetyNoteTa: string;
  image: string;
  stockStatus: StockStatus;
  deliveryDaysInStock: string;
  deliveryDaysLowStock: string;
  variants: ProductVariant[];
  isFeatured: boolean;
  averageRating: number;
  ratingCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeliveryZone {
  id: string;
  nameEn: string;
  nameTa: string;
  fee: number;
  etaInStockEn: string;
  etaInStockTa: string;
  etaLowStockEn: string;
  etaLowStockTa: string;
}

export interface StoreSettings {
  brandNameEn: string;
  brandNameTa: string;
  whatsappNumber: string;
  pickupAddressEn: string;
  pickupAddressTa: string;
  noShopNoticeEn: string;
  noShopNoticeTa: string;
  mapQuery: string;
  deliveryZones: DeliveryZone[];
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface OrderConfirmation {
  orderCode: string;
  customerName: string;
  deliveryZone: DeliveryZone;
  items: {
    productId: string;
    nameEn: string;
    nameTa: string;
    variantId: string;
    labelEn: string;
    labelTa: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  stockDecision: 'ready_dispatch' | 'batch_preparation';
  estimatedDeliveryEn: string;
  estimatedDeliveryTa: string;
  whatsappUrl: string;
  createdAt: string;
}

export interface PrivateFeedbackItem {
  id: string;
  customerName: string;
  phone: string;
  productId: string | null;
  rating: number | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminOrderItem {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryZoneId: string;
  deliveryZoneLabel: string;
  customerAddress: string;
  notes: string;
  items: OrderConfirmation['items'];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  stockDecision: string;
  estimatedDeliveryEn: string;
  estimatedDeliveryTa: string;
  whatsappUrl: string;
  status: 'new' | 'confirmed' | 'delivered';
  createdAt: string;
}

export interface AppUser {
  id: string;
  name: string;
  phone: string;
  isLoggedIn: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export interface AdminUsersSummary {
  loggedInCount: number;
  totalCount: number;
  loggedInUsers: AppUser[];
  allUsers: AppUser[];
}
