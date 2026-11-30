import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type { CategorySlug, Product } from '../../shared/types.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { fetchProducts } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';

const CATEGORIES: Array<{ slug: CategorySlug; label: string }> = [
  { slug: 'all', label: 'All objects' },
  { slug: 'tableware', label: 'Tableware' },
  { slug: 'tea-coffee', label: 'Tea & coffee' },
  { slug: 'wood-brass', label: 'Wood & brass' },
  { slug: 'lighting-textiles', label: 'Lighting & textiles' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to high' },
  { value: 'price-desc', label: 'Price: High to low' },
  { value: 'rating', label: 'Highest rated' },
];

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('category') as CategorySlug) || 'all';
  const [category, setCategory] = useState<CategorySlug>(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramCat = (searchParams.get('category') as CategorySlug) || 'all';
    if (CATEGORIES.some((c) => c.slug === paramCat)) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(() => {
      fetchProducts({
        category,
        q: searchQuery,
        sort,
        inStock: inStockOnly,
      })
        .then((list) => {
          if (active) setProducts(list);
        })
        .catch((err) => {
          if (!active) return;
          if (err instanceof GatewayBlockedError) {
            setError(
              `Blocked by API Security AI Gateway (HTTP ${err.status}): ${err.message}`,
            );
          } else {
            setError(err instanceof Error ? err.message : 'Unable to load catalog.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 100);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, searchQuery, sort, inStockOnly]);

  const selectCategory = (slug: CategorySlug) => {
    setCategory(slug);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSort('featured');
    setInStockOnly(false);
    selectCategory('all');
  };

  const hasActiveFilters =
    category !== 'all' || searchQuery.trim() !== '' || inStockOnly || sort !== 'featured';

  const resultLabel = useMemo(() => {
    if (loading) return 'Loading objects';
    return `${products.length} ${products.length === 1 ? 'object' : 'objects'}`;
  }, [loading, products.length]);

  return (
    <main className="overflow-x-hidden">
      {/* Editorial Hero: stacked in reading order on mobile, edge-blended scene on desktop */}
      <section className="relative border-b border-[#1f1b16]/8 bg-[#f7f4ee]">
        <div className="relative mx-auto max-w-[1440px]">
          {/* Desktop scene background */}
          <div className="hidden md:block">
            <div className="relative min-h-[600px] lg:min-h-[660px]">
              <img
                src="/images/hero-kiln.jpg"
                alt="Matte stoneware pour-over carafe, fluted vessels, and oiled American walnut board on sunlit plaster"
                className="absolute inset-0 h-full w-full object-cover object-right"
              />
              {/* Edge blend into #f7f4ee so there is no hard border */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #f7f4ee 0%, rgba(247,244,238,0.88) 32%, rgba(247,244,238,0) 62%), linear-gradient(180deg, rgba(247,244,238,0) 78%, #f7f4ee 100%)',
                }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex min-h-[600px] max-w-xl flex-col justify-center px-6 py-24 lg:min-h-[660px] lg:px-8">
                <p className="font-mono text-[12px] leading-4 text-[#7b7266]">
                  Autumn Firing · Batch 14
                </p>
                <h1
                  className="mt-4 text-[56px] font-normal leading-[1.04] tracking-[-0.03em] text-[#1f1b16] lg:text-[64px]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Objects shaped for daily use
                </h1>
                <p className="mt-5 max-w-md text-[18px] leading-[1.55] text-[#5e554a]">
                  Small-batch stoneware ceramics, oiled American walnut, and unlacquered
                  brass built to age quietly on your table
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <a
                    href="#catalog"
                    className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors duration-150 hover:bg-[#332c24]"
                  >
                    <span>Explore collection</span>
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </a>
                  <Link
                    to="/product/solis-pour-over-carafe"
                    className="inline-flex h-11 items-center rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7]/92 px-5 text-[14px] font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#fdfbf7]"
                  >
                    View Solis Carafe
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile layout: copy and actions above the scene so nothing overlaps the ceramics */}
          <div className="md:hidden">
            <div className="px-4 pb-8 pt-10">
              <p className="font-mono text-[12px] leading-4 text-[#7b7266]">
                Autumn Firing · Batch 14
              </p>
              <h1
                className="mt-3 text-[38px] font-normal leading-[1.06] tracking-[-0.025em] text-[#1f1b16]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Objects shaped for daily use
              </h1>
              <p className="mt-4 text-[16px] leading-[1.55] text-[#5e554a]">
                Small-batch stoneware ceramics, oiled American walnut, and unlacquered brass
                built to age quietly on your table
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7] transition-colors duration-150 hover:bg-[#332c24]"
                >
                  <span>Explore collection</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </a>
                <Link
                  to="/product/solis-pour-over-carafe"
                  className="inline-flex h-11 items-center rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-5 text-[14px] font-medium text-[#1f1b16]"
                >
                  View Solis Carafe
                </Link>
              </div>
            </div>
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src="/images/hero-kiln.jpg"
                alt="Matte stoneware pour-over carafe, fluted vessels, and oiled American walnut board"
                className="h-full w-full object-cover object-right"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#f7f4ee] to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section
        id="catalog"
        className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 md:flex-row md:items-end">
          <div>
            <h2
              className="text-[28px] font-normal tracking-[-0.02em] text-[#1f1b16] sm:text-[36px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              The collection
            </h2>
            <p className="mt-2 text-[14px] leading-5 text-[#5e554a]">
              Thrown, milled, and finished in limited runs. Ready to dispatch within two
              business days.
            </p>
          </div>

          <span className="font-mono text-[12px] tabular-nums text-[#7b7266]">
            {resultLabel}
          </span>
        </div>

        {/* Category Tabs + Search + Sort Toolbar */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Product categories"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCategory(cat.slug)}
                  className={`h-9 rounded-[8px] px-4 text-[14px] transition-colors duration-150 ${
                    active
                      ? 'bg-[#1f1b16] font-medium text-[#fdfbf7]'
                      : 'border border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5e554a] hover:border-[#1f1b16]/20 hover:text-[#1f1b16]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-[224px]">
              <Search
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7b7266]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by material or name"
                aria-label="Filter catalog"
                className="h-9 w-full rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] pl-9 pr-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>

            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] px-3 text-[13px] text-[#5e554a] hover:text-[#1f1b16]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#b4532a]"
              />
              <span>In stock</span>
            </label>

            <div className="relative flex items-center">
              <SlidersHorizontal
                size={15}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 text-[#7b7266]"
              />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort objects"
                className="h-9 rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] pl-9 pr-7 text-[13px] text-[#1f1b16]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-[8px] px-3 text-[13px] text-[#b4532a] hover:bg-[#efe9df]"
              >
                <X size={15} strokeWidth={1.5} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Grid */}
        {error ? (
          <div className="mt-10 rounded-[12px] border border-[#dc2626]/20 bg-[#fdfbf7] p-8 text-center">
            <p className="text-[15px] text-[#dc2626]">{error}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 h-9 rounded-[8px] bg-[#1f1b16] px-4 text-[13px] font-medium text-[#fdfbf7]"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx}>
                <div className="aspect-[3/4] rounded-[12px] bg-[#efe9df]" />
                <div className="mt-3 h-4 w-3/4 rounded bg-[#efe9df]" />
                <div className="mt-2 h-3.5 w-1/2 rounded bg-[#efe9df]" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-10 rounded-[12px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-12 text-center">
            <p className="text-[16px] font-medium text-[#1f1b16]">
              No matching objects found
            </p>
            <p className="mt-1 text-[14px] text-[#5e554a]">
              Try clearing your search term or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
            >
              Show all objects
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Studio Craft Section */}
      <section className="mx-auto max-w-[1440px] px-4 pt-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-[16px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-[12px] leading-4 text-[#b4532a]">
              Material honesty
            </p>
            <h2
              className="mt-3 text-[28px] font-normal leading-[1.15] tracking-[-0.02em] text-[#1f1b16] sm:text-[36px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Fired to cone 10, milled from solid heartwood
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-[1.65] text-[#5e554a]">
              Every ceramic form is vitrified at 1,300 °C so unglazed rims and foot rings
              stay waterproof and durable without synthetic sealants. Our timber pieces use
              FSC-certified American walnut and white oak finished strictly in cold-pressed
              tung oil and raw beeswax.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#1f1b16]/8 pt-6">
              <div>
                <div className="font-mono text-[20px] font-medium tabular-nums text-[#1f1b16]">
                  1,300 °C
                </div>
                <div className="mt-1 text-[12px] text-[#7b7266]">Stoneware firing</div>
              </div>
              <div>
                <div className="font-mono text-[20px] font-medium tabular-nums text-[#1f1b16]">
                  320 gsm
                </div>
                <div className="mt-1 text-[12px] text-[#7b7266]">Belgian flax weave</div>
              </div>
              <div>
                <div className="font-mono text-[20px] font-medium tabular-nums text-[#1f1b16]">
                  30 days
                </div>
                <div className="mt-1 text-[12px] text-[#7b7266]">Trial &amp; returns</div>
              </div>
            </div>
            <Link
              to="/craft"
              className="mt-8 inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-4 text-[14px] font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#efe9df]"
            >
              <span>Read workshop &amp; care guide</span>
              <ArrowRight size={15} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <img
              src="/images/prod-vase.jpg"
              alt="Alder fluted stoneware vessel"
              className="aspect-[3/4] w-full rounded-[12px] border border-[#1f1b16]/8 object-cover"
            />
            <img
              src="/images/prod-board.jpg"
              alt="Vesper walnut serving board"
              className="aspect-[3/4] w-full rounded-[12px] border border-[#1f1b16]/8 object-cover"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
