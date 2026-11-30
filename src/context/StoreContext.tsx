import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  CartItem,
  Product,
  ProductVariant,
  PromoValidationResult,
} from '../../shared/types.ts';
import { validatePromo } from '../lib/api.ts';

const CART_STORAGE_KEY = 'kf_cart_v1';
const WISHLIST_STORAGE_KEY = 'kf_wishlist_v1';
const ORDERS_STORAGE_KEY = 'kf_recent_orders_v1';
const PROMO_STORAGE_KEY = 'kf_promo_v1';

export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  recentOrderNumbers: string[];
  promo: PromoValidationResult | null;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  toast: string | null;
  cartCount: number;
  subtotalCents: number;
  discountCents: number;
  freeShippingRemainingCents: number;
  setIsCartOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    variant: ProductVariant,
    quantity?: number,
    openDrawer?: boolean,
  ) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  applyPromoCode: (code: string) => Promise<PromoValidationResult>;
  clearPromoCode: () => void;
  recordOrderNumber: (orderNumber: string) => void;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage(WISHLIST_STORAGE_KEY, []),
  );
  const [recentOrderNumbers, setRecentOrderNumbers] = useState<string[]>(() =>
    readStorage(ORDERS_STORAGE_KEY, []),
  );
  const [promoCodeString, setPromoCodeString] = useState<string>(() =>
    readStorage(PROMO_STORAGE_KEY, ''),
  );
  const [promo, setPromo] = useState<PromoValidationResult | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(recentOrderNumbers));
  }, [recentOrderNumbers]);

  useEffect(() => {
    window.localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(promoCodeString));
  }, [promoCodeString]);

  const subtotalCents = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [cart],
  );

  // Re-validate active promo code whenever cart subtotal changes
  useEffect(() => {
    if (!promoCodeString || subtotalCents === 0) {
      setPromo(null);
      return;
    }
    let active = true;
    validatePromo(promoCodeString, subtotalCents)
      .then((res) => {
        if (!active) return;
        if (res.valid) {
          setPromo(res);
        } else {
          setPromo(res);
        }
      })
      .catch(() => {
        if (active) setPromo(null);
      });
    return () => {
      active = false;
    };
  }, [promoCodeString, subtotalCents]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addToCart = useCallback(
    (
      product: Product,
      variant: ProductVariant,
      quantity = 1,
      openDrawer = true,
    ) => {
      if (variant.stock <= 0) {
        showToast(`${product.name} (${variant.label}) is out of stock.`);
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === variant.id);
        if (existing) {
          const nextQty = Math.min(variant.stock, existing.quantity + quantity);
          return prev.map((i) =>
            i.variantId === variant.id
              ? { ...i, quantity: nextQty, maxStock: variant.stock }
              : i,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId: variant.id,
            slug: product.slug,
            name: product.name,
            variantLabel: variant.label,
            sku: variant.sku,
            imageUrl: product.imageUrl,
            unitPriceCents: variant.priceCents,
            quantity: Math.min(variant.stock, Math.max(1, quantity)),
            maxStock: variant.stock,
          },
        ];
      });

      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        showToast(`Added ${product.name} (${variant.label}) to bag`);
      }
    },
    [showToast],
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock, Math.max(1, quantity)) }
          : i,
      ),
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCodeString('');
    setPromo(null);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          if (productName) showToast(`Removed ${productName} from saved`);
          return prev.filter((id) => id !== productId);
        }
        if (productName) showToast(`Saved ${productName}`);
        return [...prev, productId];
      });
    },
    [showToast],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  const applyPromoCode = useCallback(
    async (code: string) => {
      const normalized = code.trim().toUpperCase();
      const result = await validatePromo(normalized, subtotalCents);
      if (result.valid) {
        setPromoCodeString(result.code);
        setPromo(result);
      } else {
        setPromo(result);
      }
      return result;
    },
    [subtotalCents],
  );

  const clearPromoCode = useCallback(() => {
    setPromoCodeString('');
    setPromo(null);
  }, []);

  const recordOrderNumber = useCallback((orderNumber: string) => {
    setRecentOrderNumbers((prev) => [
      orderNumber,
      ...prev.filter((o) => o !== orderNumber),
    ]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const discountCents = promo?.valid ? promo.discountCents : 0;
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const freeShippingRemainingCents = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - discountedSubtotal,
  );

  const value: StoreContextValue = {
    cart,
    wishlist,
    recentOrderNumbers,
    promo,
    isCartOpen,
    isSearchOpen,
    toast,
    cartCount,
    subtotalCents,
    discountCents,
    freeShippingRemainingCents,
    setIsCartOpen,
    setIsSearchOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isWishlisted,
    applyPromoCode,
    clearPromoCode,
    recordOrderNumber,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
