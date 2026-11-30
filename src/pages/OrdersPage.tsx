import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, Search } from 'lucide-react';
import type { OrderRecord } from '../../shared/types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { searchOrders } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';
import { formatDate, formatMoney } from '../lib/format.ts';

export function OrdersPage() {
  const { recentOrderNumbers } = useStore();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = (params: { orderNumber?: string; email?: string }) => {
    setLoading(true);
    setError(null);
    searchOrders(params)
      .then((res) => setOrders(res.orders))
      .catch((err) => {
        setOrders([]);
        if (err instanceof GatewayBlockedError) {
          setError(
            `Blocked by API Security AI Gateway (HTTP ${err.status}): ${err.message}`,
          );
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load orders.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders({});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadOrders({ orderNumber, email });
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#1f1b16]/8 pb-6">
        <h1
          className="text-[32px] font-normal tracking-[-0.02em] text-[#1f1b16]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Orders &amp; receipts
        </h1>
        <p className="mt-1 text-[14px] text-[#5e554a]">
          Look up an existing order by reference number or email address.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-6 flex flex-col gap-3 rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label htmlFor="lookup-number" className="block text-[12px] text-[#5e554a]">
            Order number
          </label>
          <input
            id="lookup-number"
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="KF-2026-XXXX"
            className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 font-mono text-[13px] text-[#1f1b16]"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="lookup-email" className="block text-[12px] text-[#5e554a]">
            Email address
          </label>
          <input
            id="lookup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="clara@example.com"
            className="mt-1 h-10 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
          >
            <Search size={15} strokeWidth={1.5} />
            <span>Look up</span>
          </button>
          {(orderNumber || email) && (
            <button
              type="button"
              onClick={() => {
                setOrderNumber('');
                setEmail('');
                loadOrders({});
              }}
              className="h-10 rounded-[8px] border border-[#1f1b16]/12 px-4 text-[13px] text-[#5e554a]"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="mt-8 text-[14px] text-[#7b7266]">Loading orders...</div>
      ) : error ? (
        <div
          role="alert"
          className="mt-8 rounded-[14px] border border-[#dc2626]/25 bg-[#fdfbf7] p-8 text-center text-[14px] text-[#dc2626]"
        >
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#efe9df] text-[#5e554a]">
            <Package size={20} strokeWidth={1.5} />
          </div>
          <p className="mt-4 text-[15px] font-medium text-[#1f1b16]">
            No orders found
          </p>
          <p className="mt-1 text-[13px] text-[#5e554a]">
            Placed orders appear here with full itemized receipts.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const isRecent = recentOrderNumbers.includes(order.orderNumber);
            return (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-[14px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[15px] font-medium text-[#1f1b16]">
                      {order.orderNumber}
                    </span>
                    <span className="rounded-[6px] bg-[#16a34a]/10 px-2 py-0.5 font-mono text-[11px] text-[#16a34a]">
                      {order.status}
                    </span>
                    {isRecent && (
                      <span className="rounded-[6px] bg-[#efe9df] px-2 py-0.5 font-mono text-[11px] text-[#5e554a]">
                        This session
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] text-[#5e554a]">
                    {order.customerName} · {order.items.length}{' '}
                    {order.items.length === 1 ? 'object' : 'objects'} ·{' '}
                    {formatDate(order.createdAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <span className="font-mono text-[16px] font-medium tabular-nums text-[#1f1b16]">
                    {formatMoney(order.totalCents)}
                  </span>
                  <Link
                    to={`/orders/${order.orderNumber}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3.5 text-[13px] font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                  >
                    <span>Receipt</span>
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
