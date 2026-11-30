import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, Tag } from 'lucide-react';
import type { ShippingAddress, ShippingMethod } from '../../shared/types.ts';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  useStore,
} from '../context/StoreContext.tsx';
import { createOrder } from '../lib/api.ts';
import { formatMoney } from '../lib/format.ts';

export function CheckoutPage() {
  const {
    cart,
    subtotalCents,
    discountCents,
    promo,
    applyPromoCode,
    clearPromoCode,
    clearCart,
    recordOrderNumber,
  } = useStore();
  const navigate = useNavigate();

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: '',
    email: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
  });
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoNote, setPromoNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const standardShippingCost =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : 1200;
  const shippingCents =
    shippingMethod === 'express' ? 2400 : standardShippingCost;
  const taxCents = Math.round(discountedSubtotal * 0.08);
  const totalCents = discountedSubtotal + shippingCents + taxCents;

  const fillDemoDetails = () => {
    setAddress({
      fullName: 'Clara Vance',
      email: 'clara@example.com',
      phone: '503-555-0148',
      line1: '742 NW Flanders St',
      line2: 'Apt 4B',
      city: 'Portland',
      state: 'OR',
      postalCode: '97209',
      country: 'United States',
    });
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('08/29');
    setCardCvc('424');
    setError(null);
  };

  const handlePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    try {
      const res = await applyPromoCode(promoInput);
      setPromoNote(res.message);
      if (res.valid) setPromoInput('');
    } catch (err) {
      setPromoNote(err instanceof Error ? err.message : 'Unable to apply code.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cart.length === 0) {
      setError('Your bag is empty.');
      return;
    }

    const digits = cardNumber.replace(/\s+/g, '');
    if (digits.length < 12 || !cardExpiry.trim() || cardCvc.trim().length < 3) {
      setError('Please enter valid demo payment card details.');
      return;
    }

    setSubmitting(true);
    try {
      const { order } = await createOrder({
        items: cart.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingAddress: address,
        shippingMethod,
        promoCode: promo?.valid ? promo.code : undefined,
      });

      recordOrderNumber(order.orderNumber);
      clearCart();
      navigate(`/orders/${order.orderNumber}`, { state: { order } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1
          className="text-[30px] font-normal text-[#1f1b16]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Nothing in your bag to check out
        </h1>
        <p className="mt-2 text-[14px] text-[#5e554a]">
          Select objects from the catalog before proceeding to checkout.
        </p>
        <Link
          to="/#catalog"
          className="mt-6 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
        >
          Return to collection
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#1f1b16]/8 pb-5">
        <div>
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#5e554a] hover:text-[#1f1b16]"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Back to bag</span>
          </Link>
          <h1
            className="mt-2 text-[32px] font-normal tracking-[-0.02em] text-[#1f1b16]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Checkout
          </h1>
        </div>

        <button
          type="button"
          onClick={fillDemoDetails}
          className="h-9 rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-3.5 text-[13px] font-medium text-[#1f1b16] transition-colors hover:bg-[#efe9df]"
        >
          Fill demo shipping &amp; card
        </button>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Form */}
        <form onSubmit={handlePlaceOrder} className="space-y-8 lg:col-span-7">
          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#dc2626]/25 bg-[#dc2626]/6 px-4 py-3 text-[14px] text-[#dc2626]"
            >
              {error}
            </div>
          )}

          {/* Section 1: Contact & Shipping */}
          <section className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
            <h2 className="text-[16px] font-medium text-[#1f1b16]">
              1. Contact &amp; shipping address
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="block text-[13px] text-[#5e554a]">
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-[13px] text-[#5e554a]">
                  Email for order updates
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={address.email}
                  onChange={(e) => setAddress({ ...address, email: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-[13px] text-[#5e554a]">
                  Phone number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="line1" className="block text-[13px] text-[#5e554a]">
                  Street address
                </label>
                <input
                  id="line1"
                  type="text"
                  required
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="line2" className="block text-[13px] text-[#5e554a]">
                  Apartment, suite, or studio (optional)
                </label>
                <input
                  id="line2"
                  type="text"
                  value={address.line2}
                  onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div>
                <label htmlFor="city" className="block text-[13px] text-[#5e554a]">
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="state" className="block text-[13px] text-[#5e554a]">
                    State / Region
                  </label>
                  <input
                    id="state"
                    type="text"
                    required
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                  />
                </div>
                <div>
                  <label htmlFor="postalCode" className="block text-[13px] text-[#5e554a]">
                    Postal code
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    required
                    value={address.postalCode}
                    onChange={(e) =>
                      setAddress({ ...address, postalCode: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Delivery Method */}
          <section className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
            <h2 className="text-[16px] font-medium text-[#1f1b16]">
              2. Delivery method
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start justify-between rounded-[10px] border p-4 transition-colors ${
                  shippingMethod === 'standard'
                    ? 'border-[#1f1b16] bg-[#f7f4ee]'
                    : 'border-[#1f1b16]/10 bg-[#fdfbf7]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'standard'}
                    onChange={() => setShippingMethod('standard')}
                    className="mt-1 accent-[#b4532a]"
                  />
                  <div>
                    <div className="text-[14px] font-medium text-[#1f1b16]">
                      Standard Ground
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#5e554a]">
                      3–5 business days, molded pulp crating
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[13px] tabular-nums text-[#1f1b16]">
                  {standardShippingCost === 0 ? 'Free' : formatMoney(standardShippingCost)}
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start justify-between rounded-[10px] border p-4 transition-colors ${
                  shippingMethod === 'express'
                    ? 'border-[#1f1b16] bg-[#f7f4ee]'
                    : 'border-[#1f1b16]/10 bg-[#fdfbf7]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                    className="mt-1 accent-[#b4532a]"
                  />
                  <div>
                    <div className="text-[14px] font-medium text-[#1f1b16]">
                      Express 2-Day Air
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#5e554a]">
                      2 business days, insured carrier
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[13px] tabular-nums text-[#1f1b16]">
                  $24.00
                </span>
              </label>
            </div>
          </section>

          {/* Section 3: Payment */}
          <section className="rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                3. Payment details
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#7b7266]">
                <Lock size={12} strokeWidth={1.5} />
                Demo sandbox checkout — no real card charged
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="cardNumber" className="block text-[13px] text-[#5e554a]">
                  Card number
                </label>
                <input
                  id="cardNumber"
                  type="text"
                  inputMode="numeric"
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4242 4242 4242 4242"
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[14px] text-[#1f1b16]"
                />
              </div>

              <div>
                <label htmlFor="cardExpiry" className="block text-[13px] text-[#5e554a]">
                  Expiry (MM/YY)
                </label>
                <input
                  id="cardExpiry"
                  type="text"
                  required
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  placeholder="08/29"
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[14px] text-[#1f1b16]"
                />
              </div>

              <div>
                <label htmlFor="cardCvc" className="block text-[13px] text-[#5e554a]">
                  Security code
                </label>
                <input
                  id="cardCvc"
                  type="text"
                  inputMode="numeric"
                  required
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value)}
                  placeholder="424"
                  className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[14px] text-[#1f1b16]"
                />
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-[#1f1b16] px-6 text-[15px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24] disabled:opacity-50"
          >
            <CheckCircle2 size={17} strokeWidth={1.5} />
            <span>
              {submitting
                ? 'Confirming inventory & placing order...'
                : `Place order · ${formatMoney(totalCents)}`}
            </span>
          </button>
        </form>

        {/* Right: Sticky Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6">
            <h2 className="text-[16px] font-medium text-[#1f1b16]">Order summary</h2>

            <ul className="mt-4 divide-y divide-[#1f1b16]/8">
              {cart.map((item) => (
                <li key={item.variantId} className="flex items-center gap-3.5 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-16 w-13 shrink-0 rounded-[8px] border border-[#1f1b16]/8 bg-[#efe9df] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium text-[#1f1b16]">
                      {item.name}
                    </div>
                    <div className="text-[12px] text-[#7b7266]">
                      {item.variantLabel} · Qty {item.quantity}
                    </div>
                  </div>
                  <div className="font-mono text-[14px] tabular-nums text-[#1f1b16]">
                    {formatMoney(item.unitPriceCents * item.quantity)}
                  </div>
                </li>
              ))}
            </ul>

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
              <form onSubmit={handlePromo} className="mt-4 border-t border-[#1f1b16]/8 pt-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code"
                    aria-label="Checkout promo code"
                    className="h-9 flex-1 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-[8px] border border-[#1f1b16]/12 bg-[#efe9df] px-3.5 text-[13px] font-medium text-[#1f1b16]"
                  >
                    Apply
                  </button>
                </div>
                {promoNote && (
                  <p className="mt-1.5 text-[12px] text-[#b4532a]">{promoNote}</p>
                )}
              </form>
            )}

            <dl className="mt-4 space-y-2 border-t border-[#1f1b16]/8 pt-4 text-[14px]">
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
                <dt>Shipping</dt>
                <dd className="font-mono tabular-nums text-[#1f1b16]">
                  {shippingCents === 0 ? 'Free' : formatMoney(shippingCents)}
                </dd>
              </div>
              <div className="flex justify-between text-[#5e554a]">
                <dt>Tax (8%)</dt>
                <dd className="font-mono tabular-nums text-[#1f1b16]">
                  {formatMoney(taxCents)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#1f1b16]/8 pt-3 text-[16px] font-medium text-[#1f1b16]">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">{formatMoney(totalCents)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </main>
  );
}
