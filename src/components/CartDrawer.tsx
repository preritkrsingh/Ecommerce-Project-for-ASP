import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  useStore,
} from '../context/StoreContext.tsx';
import { formatMoney } from '../lib/format.ts';

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    subtotalCents,
    discountCents,
    freeShippingRemainingCents,
    promo,
    updateQuantity,
    removeFromCart,
    applyPromoCode,
    clearPromoCode,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoStatus, setPromoStatus] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const progressPct = Math.min(
    100,
    Math.round(((subtotalCents - discountCents) / FREE_SHIPPING_THRESHOLD_CENTS) * 100),
  );
  const estimatedSubtotal = Math.max(0, subtotalCents - discountCents);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setApplyingPromo(true);
    setPromoStatus(null);
    try {
      const res = await applyPromoCode(promoInput);
      setPromoStatus(res.message);
      if (res.valid) setPromoInput('');
    } catch (err) {
      setPromoStatus(err instanceof Error ? err.message : 'Unable to apply code.');
    } finally {
      setApplyingPromo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1f1b16]/35 backdrop-blur-[2px]"
      onClick={() => setIsCartOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col border-l border-[#1f1b16]/10 bg-[#fdfbf7] shadow-[-12px_0_40px_rgba(31,27,22,0.14)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1f1b16]/8 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={18} strokeWidth={1.5} className="text-[#1f1b16]" />
            <h2 className="text-[16px] font-medium text-[#1f1b16]">Your bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#5e554a] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
            aria-label="Close bag"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {/* Free shipping progress meter */}
        {cart.length > 0 && (
          <div className="border-b border-[#1f1b16]/8 bg-[#f7f4ee] px-6 py-3">
            <div className="flex items-center justify-between text-[13px] text-[#5e554a]">
              {freeShippingRemainingCents > 0 ? (
                <span>
                  <span className="font-mono tabular-nums text-[#1f1b16]">
                    {formatMoney(freeShippingRemainingCents)}
                  </span>{' '}
                  away from complimentary shipping
                </span>
              ) : (
                <span className="font-medium text-[#16a34a]">
                  Complimentary shipping unlocked
                </span>
              )}
              <span className="font-mono text-[12px] tabular-nums text-[#7b7266]">
                {progressPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1f1b16]/10">
              <div
                className="h-full rounded-full bg-[#b4532a] transition-[width] duration-300 ease-quiet"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Line items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#efe9df] text-[#5e554a]">
                <ShoppingBag size={20} strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-[15px] font-medium text-[#1f1b16]">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-[260px] text-[13px] text-[#5e554a]">
                Explore stoneware vessels, walnut boards, and brass pieces in the catalog.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/#catalog');
                }}
                className="mt-5 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24]"
              >
                Browse collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#1f1b16]/8">
              {cart.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-4">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setIsCartOpen(false)}
                    className="h-22 w-18 shrink-0 overflow-hidden rounded-[8px] border border-[#1f1b16]/8 bg-[#efe9df]"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className="block truncate text-[14px] font-medium text-[#1f1b16] hover:text-[#b4532a]"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-[12px] text-[#7b7266]">
                          {item.variantLabel} · <span className="font-mono">{item.sku}</span>
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[14px] tabular-nums text-[#1f1b16]">
                        {formatMoney(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-8 items-center rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#5e554a] hover:text-[#1f1b16]"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus size={14} strokeWidth={1.5} />
                        </button>
                        <span className="w-7 text-center font-mono text-[13px] tabular-nums text-[#1f1b16]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#5e554a] hover:text-[#1f1b16] disabled:opacity-35"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus size={14} strokeWidth={1.5} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] text-[#7b7266] transition-colors hover:bg-[#efe9df] hover:text-[#dc2626]"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary footer */}
        {cart.length > 0 && (
          <div className="border-t border-[#1f1b16]/8 bg-[#f7f4ee] px-6 py-5">
            {promo?.valid ? (
              <div className="mb-3 flex items-center justify-between rounded-[8px] border border-[#16a34a]/25 bg-[#fdfbf7] px-3 py-2 text-[13px]">
                <div className="flex items-center gap-2 text-[#1f1b16]">
                  <Tag size={14} strokeWidth={1.5} className="text-[#16a34a]" />
                  <span className="font-mono font-medium">{promo.code}</span>
                  <span className="text-[#5e554a]">{promo.description}</span>
                </div>
                <button
                  type="button"
                  onClick={clearPromoCode}
                  className="text-[12px] text-[#7b7266] hover:text-[#1f1b16]"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyPromo} className="mb-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. KILN10)"
                    className="h-9 flex-1 rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266]"
                    aria-label="Promo code"
                  />
                  <button
                    type="submit"
                    disabled={applyingPromo}
                    className="h-9 rounded-[8px] border border-[#1f1b16]/12 bg-[#efe9df] px-3.5 text-[13px] font-medium text-[#1f1b16] transition-colors hover:bg-[#e5ddd0] disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
                {promoStatus && (
                  <p className="mt-1.5 text-[12px] text-[#b4532a]">{promoStatus}</p>
                )}
              </form>
            )}

            <div className="space-y-1.5 text-[14px]">
              <div className="flex justify-between text-[#5e554a]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#1f1b16]">
                  {formatMoney(subtotalCents)}
                </span>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-[#16a34a]">
                  <span>Discount ({promo?.code})</span>
                  <span className="font-mono tabular-nums">
                    -{formatMoney(discountCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#5e554a]">
                <span>Estimated shipping</span>
                <span className="font-mono tabular-nums text-[#1f1b16]">
                  {freeShippingRemainingCents === 0 ? 'Free' : '$12.00'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#1f1b16]/8 pt-2 text-[15px] font-medium text-[#1f1b16]">
                <span>Estimated total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(
                    estimatedSubtotal + (freeShippingRemainingCents === 0 ? 0 : 1200),
                  )}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24]"
              >
                <span>Proceed to checkout</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex h-9 w-full items-center justify-center rounded-[8px] text-[13px] text-[#5e554a] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
              >
                View full bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
