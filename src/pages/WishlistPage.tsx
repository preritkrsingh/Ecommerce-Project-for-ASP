import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import type { Product } from '../../shared/types.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { fetchProducts } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';

export function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchProducts()
      .then((list) => {
        if (active) setProducts(list);
      })
      .catch((err) => {
        if (!active) return;
        setProducts([]);
        if (err instanceof GatewayBlockedError) {
          setError(
            `Blocked by API Security AI Gateway (HTTP ${err.status}): ${err.message}`,
          );
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load saved objects.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#1f1b16]/8 pb-6">
        <h1
          className="text-[32px] font-normal tracking-[-0.02em] text-[#1f1b16]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Saved objects
        </h1>
        <p className="mt-1 text-[14px] text-[#5e554a]">
          Pieces bookmarked in this browser for your table or studio.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 text-[14px] text-[#7b7266]">Loading saved objects...</div>
      ) : error ? (
        <div
          role="alert"
          className="mt-10 rounded-[16px] border border-[#dc2626]/25 bg-[#fdfbf7] p-8 text-center text-[14px] text-[#dc2626]"
        >
          {error}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="mt-10 rounded-[16px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#efe9df] text-[#5e554a]">
            <Heart size={20} strokeWidth={1.5} />
          </div>
          <p className="mt-4 text-[16px] font-medium text-[#1f1b16]">
            No saved objects yet
          </p>
          <p className="mt-1 text-[14px] text-[#5e554a]">
            Tap the heart icon on any piece to keep a shortlist here.
          </p>
          <Link
            to="/#catalog"
            className="mt-5 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
          >
            Browse collection
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
