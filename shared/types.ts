export type CategorySlug =
  | 'all'
  | 'tableware'
  | 'tea-coffee'
  | 'wood-brass'
  | 'lighting-textiles';

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  label: string;
  colorHex: string | null;
  priceCents: number;
  stock: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: Exclude<CategorySlug, 'all'>;
  categoryLabel: string;
  material: string;
  origin: string;
  careNote: string;
  imageUrl: string;
  secondaryImageUrl: string;
  badge: string | null;
  featured: boolean;
  ratingAvg: number;
  reviewCount: number;
  specs: ProductSpec[];
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  variantLabel: string;
  sku: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  maxStock: number;
}

export interface PromoValidationResult {
  valid: boolean;
  code: string;
  description: string;
  discountCents: number;
  message: string;
}

export type ShippingMethod = 'standard' | 'express';

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CreateOrderRequest {
  items: Array<{
    productId: string;
    variantId: string;
    quantity: number;
  }>;
  shippingAddress: ShippingAddress;
  shippingMethod: ShippingMethod;
  promoCode?: string;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: 'confirmed' | 'packing' | 'shipped';
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  shippingMethod: ShippingMethod;
  promoCode: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  createdAt: string;
  items: OrderItemRecord[];
}
