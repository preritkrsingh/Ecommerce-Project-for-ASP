import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../lib/format.ts';

export function CartPage() {
  const {
    cart,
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
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const handlePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    try {
      const res = await applyPromoCode(promoInput);
      setPromoMessage(res.message);
      if (res.valid) setPromoInput('');
    } catch (err) {
      setPromoMessage(err instanceof Error ? err.message : 'Unable to apply code.');
    }
  };

  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const estimatedShipping =
    cart.length === 0 ? 0 : freeShippingRemainingCents === 0 ? 0 : 1200;
  const estimatedTax = Math.round(discountedSubtotal * 0.08);
  const estimatedTotal = discountedSubtotal + estimatedShipping + estimatedTax;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#1f1b16]/8 pb-6">
        <h1
          className="text-[32px] font-normal tracking-[-0.02em] text-[#1f1b16]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Shopping bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 rounded-[16px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#efe9df] text-[#5e554a]">
            <ShoppingBag size={20} strokeWidth={1.5} />
          </div>
          <p className="mt-4 text-[16px] font-medium text-[#1f1b16]">
            Your shopping bag is empty
          </p>
          <p className="mt-1 text-[14px] text-[#5e554a]">
            Add objects from the studio collection to calculate shipping and checkout.
          </p>
          <Link
            to="/#catalog"
            className="mt-6 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
          >
            Explore collection
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ul className="divide-y divide-[#1f1b16]/8 rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] px-6">
              {cart.map((item) => (
                <li
                  key={item.variantId}
                  className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="h-28 w-22 shrink-0 overflow-hidden rounded-[8px] border border-[#1f1b16]/8 bg-[#efe9df]"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.slug}`}
                      className="text-[16px] font-medium text-[#1f1b16] hover:text-[#b4532a]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-[13px] text-[#5e554a]">
                      {item.variantLabel} · <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="mt-1 font-mono text-[13px] tabular-nums text-[#7b7266]">
                      {formatMoney(item.unitPriceCents)} each
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:justify-end">
                    <div className="inline-flex h-9 items-center rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="inline-flex h-9 w-9 items-center justify-center text-[#5e554a] hover:text-[#1f1b16]"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus size={14} strokeWidth={1.5} />
                      </button>
                      <span className="w-8 text-center font-mono text-[13px] tabular-nums text-[#1f1b16]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        className="inline-flex h-9 w-9 items-center justify-center text-[#5e554a] hover:text-[#1f1b16] disabled:opacity-35"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus size={14} strokeWidth={1.5} />
                      </button>
                    </div>

                    <div className="w-24 text-right font-mono text-[15px] font-medium tabular-nums text-[#1f1b16]">
                      {formatMoney(item.unitPriceCents * item.quantity)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#7b7266] hover:bg-[#efe9df] hover:text-[#dc2626]"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
              <h2 className="text-[16px] font-medium text-[#1f1b16]">Order summary</h2>

              {promo?.valid ? (
                <div className="mt-4 flex items-center justify-between rounded-[8px] border border-[#16a34a]/25 bg-[#f7f4ee] px-3 py-2 text-[13px]">
                  <div className="flex items-center gap-2">
                    <Tag size={14} strokeWidth={1.5} className="text-[#16a34a]" />
                    <span className="font-mono font-medium">{promo.code}</span>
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
                <form onSubmit={handlePromo} className="mt-4">
                  <label htmlFor="cart-promo" className="block text-[12px] text-[#5e554a]">
                    Promo code (try KILN10 or WELCOME20)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="cart-promo"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Enter code"
                      className="h-9 flex-1 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-[8px] border border-[#1f1b16]/12 bg-[#efe9df] px-3.5 text-[13px] font-medium text-[#1f1b16] hover:bg-[#e5ddd0]"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && (
                    <p className="mt-1.5 text-[12px] text-[#b4532a]">{promoMessage}</p>
                  )}
                </form>
              )}

              <dl className="mt-5 space-y-2.5 border-t border-[#1f1b16]/8 pt-4 text-[14px]">
                <div className="flex justify-between text-[#5e554a]">
                  <dt>Subtotal</dt>
                  <dd className="font-mono tabular-nums text-[#1f1b16]">
                    {formatMoney(subtotalCents)}
                  </dd>
                </div>
                {discountCents > 0 && (
                  <div className="flex justify-between text-[#16a34a]">
                    <dt>Discount ({promo?.code})</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatMoney(discountCents)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-[#5e554a]">
                  <dt>Standard shipping</dt>
                  <dd className="font-mono tabular-nums text-[#1f1b16]">
                    {estimatedShipping === 0 ? 'Free' : formatMoney(estimatedShipping)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#5e554a]">
                  <dt>Estimated tax (8%)</dt>
                  <dd className="font-mono tabular-nums text-[#1f1b16]">
                    {formatMoney(estimatedTax)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#1f1b16]/8 pt-3 text-[16px] font-medium text-[#1f1b16]">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">{formatMoney(estimatedTotal)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24]"
              >
                <span>Proceed to checkout</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
