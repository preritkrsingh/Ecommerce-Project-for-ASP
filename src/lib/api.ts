import type {
  CreateOrderRequest,
  OrderRecord,
  Product,
  ProductReview,
  PromoValidationResult,
} from '../../shared/types.ts';
import {
  gatewayRequestJson,
  type GatewayRequestOptions,
} from './gateway.ts';

export async function fetchProducts(params?: {
  category?: string;
  q?: string;
  sort?: string;
  inStock?: boolean;
}): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params?.category && params.category !== 'all') query.set('category', params.category);
  if (params?.q?.trim()) query.set('search', params.q.trim());
  if (params?.sort) query.set('sort', params.sort);
  if (params?.inStock) query.set('inStock', 'true');

  const qs = query.toString();
  const data = await gatewayRequestJson<{ products: Product[] }>(
    `/products${qs ? `?${qs}` : ''}`,
  );
  return data.products;
}

export async function fetchProductBySlug(slug: string): Promise<{
  product: Product;
  reviews: ProductReview[];
  related: Product[];
}> {
  return gatewayRequestJson(`/products/${encodeURIComponent(slug)}`);
}

export async function submitProductReview(
  slug: string,
  payload: { authorName: string; rating: number; title: string; body: string },
): Promise<{ review: ProductReview; ratingAvg: number; reviewCount: number }> {
  return gatewayRequestJson(`/products/${encodeURIComponent(slug)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function validatePromo(
  code: string,
  subtotalCents: number,
): Promise<PromoValidationResult> {
  return gatewayRequestJson('/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotalCents }),
  });
}

export async function createOrder(
  payload: CreateOrderRequest,
): Promise<{ order: OrderRecord }> {
  return gatewayRequestJson('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchOrderByNumber(
  orderNumber: string,
): Promise<{ order: OrderRecord }> {
  return gatewayRequestJson(`/orders/${encodeURIComponent(orderNumber)}`);
}

export async function searchOrders(params: {
  orderNumber?: string;
  email?: string;
}): Promise<{ orders: OrderRecord[] }> {
  const query = new URLSearchParams();
  if (params.orderNumber?.trim()) query.set('orderNumber', params.orderNumber.trim());
  if (params.email?.trim()) query.set('email', params.email.trim());
  const qs = query.toString();
  return gatewayRequestJson(`/orders${qs ? `?${qs}` : ''}`);
}

export async function subscribeNewsletter(email: string): Promise<{
  subscribed: boolean;
  alreadySubscribed: boolean;
  message: string;
}> {
  return gatewayRequestJson('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function runGatewayProbe(
  endpointPath: string,
  options?: GatewayRequestOptions,
): Promise<unknown> {
  return gatewayRequestJson(endpointPath, {
    ...options,
    forceGateway: true,
  });
}
