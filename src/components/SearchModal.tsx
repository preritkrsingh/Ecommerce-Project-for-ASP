import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, ArrowRight, Search, X } from 'lucide-react';
import type { Product } from '../../shared/types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { fetchProducts } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';
import { formatMoney } from '../lib/format.ts';

export function SearchModal() {
  const { isSearchOpen, setIsSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSearchOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    let active = true;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(() => {
      fetchProducts({ q: query })
        .then((products) => {
          if (active) setResults(products);
        })
        .catch((err) => {
          if (!active) return;
          setResults([]);
          if (err instanceof GatewayBlockedError) {
            setError(
              `Blocked by API Security AI Gateway (HTTP ${err.status}): ${err.message}`,
            );
          } else {
            setError(
              err instanceof Error ? err.message : 'Unable to search objects.',
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#1f1b16]/35 px-4 pt-16 backdrop-blur-[2px] sm:pt-24"
      onClick={() => setIsSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Search objects"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[16px] border border-[#1f1b16]/10 bg-[#fdfbf7] shadow-[0_20px_50px_rgba(31,27,22,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#1f1b16]/8 px-4 py-3.5">
          <Search size={18} strokeWidth={1.5} className="shrink-0 text-[#7b7266]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stoneware, walnut, brass, carafe"
            className="w-full bg-transparent text-[15px] text-[#1f1b16] placeholder:text-[#7b7266] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#7b7266] transition-colors hover:bg-[#efe9df] hover:text-[#1f1b16]"
            aria-label="Close search"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2">
          {loading ? (
            <div className="px-3 py-8 text-center text-[14px] text-[#7b7266]">
              Searching collection...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="m-2 flex items-start gap-2.5 rounded-[10px] border border-[#dc2626]/25 bg-[#dc2626]/6 p-4 text-[13px] text-[#dc2626]"
            >
              <AlertOctagon size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-8 text-center text-[14px] text-[#7b7266]">
              No objects match “{query}”
            </div>
          ) : (
            <ul className="divide-y divide-[#1f1b16]/6">
              {results.map((product) => {
                const minPrice = Math.min(...product.variants.map((v) => v.priceCents));
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        navigate(`/product/${product.slug}`);
                      }}
                      className="flex w-full items-center gap-3.5 rounded-[10px] p-2.5 text-left transition-colors hover:bg-[#efe9df]/70"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-14 w-12 shrink-0 rounded-[8px] bg-[#efe9df] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-medium text-[#1f1b16]">
                          {product.name}
                        </div>
                        <div className="truncate text-[13px] text-[#7b7266]">
                          {product.categoryLabel} · {product.material}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[13px] tabular-nums text-[#1f1b16]">
                        <span>{formatMoney(minPrice)}</span>
                        <ArrowRight size={15} strokeWidth={1.5} className="text-[#7b7266]" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
