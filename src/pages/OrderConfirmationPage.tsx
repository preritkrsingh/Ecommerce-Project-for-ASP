import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Check, Package, Printer } from 'lucide-react';
import type { OrderRecord } from '../../shared/types.ts';
import { fetchOrderByNumber } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';
import { formatDate, formatMoney } from '../lib/format.ts';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const stateOrder = (location.state as { order?: OrderRecord } | null)?.order;
  const [order, setOrder] = useState<OrderRecord | null>(stateOrder ?? null);
  const [loading, setLoading] = useState(!stateOrder);
  const [error, setError] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    if (stateOrder || !orderNumber) return;
    let active = true;
    setLoading(true);
    setError(null);
    setIsBlocked(false);
    fetchOrderByNumber(orderNumber)
      .then((res) => {
        if (active) setOrder(res.order);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof GatewayBlockedError) {
          setIsBlocked(true);
          setError(err.message);
        } else {
          setError(err instanceof Error ? err.message : 'Order not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber, stateOrder]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center text-[14px] text-[#7b7266]">
        Loading order receipt...
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-[24px] font-medium text-[#1f1b16]">
          {isBlocked ? 'Blocked by API Security AI Gateway' : 'Order not found'}
        </h1>
        <p className="mt-2 text-[14px] text-[#5e554a]">{error}</p>
        <Link
          to="/orders"
          className="mt-6 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
        >
          Search orders
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="rounded-[16px] border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1f1b16]/8 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#16a34a]">
              <Check size={16} strokeWidth={1.8} />
              <span>Order confirmed</span>
            </div>
            <h1
              className="mt-2 text-[30px] font-normal tracking-[-0.02em] text-[#1f1b16]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Thank you, {order.customerName}
            </h1>
            <p className="mt-1 text-[14px] text-[#5e554a]">
              Confirmation sent to {order.customerEmail} on {formatDate(order.createdAt)}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <div className="font-mono text-[12px] text-[#7b7266]">Order reference</div>
            <div className="mt-0.5 font-mono text-[18px] font-medium text-[#1f1b16]">
              {order.orderNumber}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-[#5e554a] hover:text-[#1f1b16] print:hidden"
            >
              <Printer size={14} strokeWidth={1.5} />
              <span>Print receipt</span>
            </button>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-[10px] bg-[#f7f4ee] p-4 text-[13px]">
          <div className="flex items-center gap-2 font-medium text-[#1f1b16]">
            <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
            <span>Confirmed</span>
          </div>
          <div className="flex items-center gap-2 text-[#7b7266]">
            <span className="h-2 w-2 rounded-full bg-[#1f1b16]/20" />
            <span>Kiln packing</span>
          </div>
          <div className="flex items-center gap-2 text-[#7b7266]">
            <span className="h-2 w-2 rounded-full bg-[#1f1b16]/20" />
            <span>Dispatched</span>
          </div>
        </div>

        {/* Shipping details */}
        <div className="mt-6 grid gap-6 border-b border-[#1f1b16]/8 pb-6 sm:grid-cols-2">
          <div>
            <h2 className="text-[12px] font-medium text-[#7b7266]">Shipping to</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#1f1b16]">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
              <br />
              {order.shippingAddress.country}
            </p>
          </div>
          <div>
            <h2 className="text-[12px] font-medium text-[#7b7266]">Delivery method</h2>
            <p className="mt-1.5 flex items-center gap-2 text-[14px] text-[#1f1b16]">
              <Package size={16} strokeWidth={1.5} className="text-[#5e554a]" />
              <span>
                {order.shippingMethod === 'express'
                  ? 'Express 2-Day Air'
                  : 'Standard Ground (3–5 business days)'}
              </span>
            </p>
          </div>
        </div>

        {/* Items */}
        <ul className="divide-y divide-[#1f1b16]/8">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-4">
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="h-16 w-13 shrink-0 rounded-[8px] border border-[#1f1b16]/8 bg-[#efe9df] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-[#1f1b16]">
                  {item.productName}
                </div>
                <div className="text-[12px] text-[#7b7266]">
                  {item.variantLabel} · <span className="font-mono">{item.sku}</span> · Qty{' '}
                  {item.quantity}
                </div>
              </div>
              <div className="font-mono text-[14px] tabular-nums text-[#1f1b16]">
                {formatMoney(item.lineTotalCents)}
              </div>
            </li>
          ))}
        </ul>

        {/* Totals */}
        <dl className="mt-4 space-y-2 border-t border-[#1f1b16]/8 pt-4 text-[14px]">
          <div className="flex justify-between text-[#5e554a]">
            <dt>Subtotal</dt>
            <dd className="font-mono tabular-nums text-[#1f1b16]">
              {formatMoney(order.subtotalCents)}
            </dd>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between text-[#16a34a]">
              <dt>Promo ({order.promoCode})</dt>
              <dd className="font-mono tabular-nums">
                -{formatMoney(order.discountCents)}
              </dd>
            </div>
          )}
          <div className="flex justify-between text-[#5e554a]">
            <dt>Shipping</dt>
            <dd className="font-mono tabular-nums text-[#1f1b16]">
              {order.shippingCents === 0 ? 'Free' : formatMoney(order.shippingCents)}
            </dd>
          </div>
          <div className="flex justify-between text-[#5e554a]">
            <dt>Tax</dt>
            <dd className="font-mono tabular-nums text-[#1f1b16]">
              {formatMoney(order.taxCents)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-[#1f1b16]/8 pt-3 text-[16px] font-medium text-[#1f1b16]">
            <dt>Total paid</dt>
            <dd className="font-mono tabular-nums">{formatMoney(order.totalCents)}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <Link
            to="/#catalog"
            className="inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
          >
            Continue browsing
          </Link>
          <Link
            to="/orders"
            className="inline-flex h-10 items-center rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-5 text-[14px] font-medium text-[#1f1b16]"
          >
            View all orders
          </Link>
        </div>
      </div>
    </main>
  );
}
