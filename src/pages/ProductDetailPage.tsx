import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import type { Product, ProductReview } from '../../shared/types.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { fetchProductBySlug, submitProductReview } from '../lib/api.ts';
import { GatewayBlockedError } from '../lib/gateway.ts';
import { formatDate, formatMoney } from '../lib/format.ts';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  // Review form state
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setIsBlocked(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    fetchProductBySlug(slug)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews);
        setRelated(data.related);
        const firstAvailable =
          data.product.variants.find((v) => v.stock > 0) ?? data.product.variants[0];
        setSelectedVariantId(firstAvailable.id);
        setActiveImage(data.product.imageUrl);
        setQuantity(1);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof GatewayBlockedError) {
          setIsBlocked(true);
          setError(err.message);
        } else {
          setError(err instanceof Error ? err.message : 'Object not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0]
    );
  }, [product, selectedVariantId]);

  const ratingBreakdown = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      if (r.rating >= 1 && r.rating <= 5) counts[r.rating - 1] += 1;
    }
    return counts;
  }, [reviews]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setSubmittingReview(true);
    setReviewMsg(null);
    try {
      const res = await submitProductReview(slug, {
        authorName,
        rating,
        title: reviewTitle,
        body: reviewBody,
      });
      setReviews((prev) => [res.review, ...prev]);
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              ratingAvg: res.ratingAvg,
              reviewCount: res.reviewCount,
            }
          : prev,
      );
      setAuthorName('');
      setRating(5);
      setReviewTitle('');
      setReviewBody('');
      setReviewMsg('Review published');
    } catch (err) {
      setReviewMsg(
        err instanceof Error ? err.message : 'Unable to submit review.',
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="aspect-[3/4] rounded-[16px] bg-[#efe9df] lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-5 w-32 rounded bg-[#efe9df]" />
            <div className="h-10 w-3/4 rounded bg-[#efe9df]" />
            <div className="h-24 w-full rounded bg-[#efe9df]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product || !activeVariant) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="text-[24px] font-medium text-[#1f1b16]">
          {isBlocked ? 'Blocked by API Security AI Gateway' : 'Object not found'}
        </h1>
        <p className="mt-2 text-[14px] text-[#5e554a]">
          {error ?? 'This object may have moved or been retired from the kiln.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-10 items-center rounded-[8px] bg-[#1f1b16] px-5 text-[14px] font-medium text-[#fdfbf7]"
        >
          Return to collection
        </Link>
      </main>
    );
  }

  const saved = isWishlisted(product.id);
  const outOfStock = activeVariant.stock <= 0;
  const images =
    product.secondaryImageUrl && product.secondaryImageUrl !== product.imageUrl
      ? [product.imageUrl, product.secondaryImageUrl]
      : [product.imageUrl];

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-1.5 text-[13px] text-[#7b7266]">
        <Link to="/" className="hover:text-[#1f1b16]">
          Collection
        </Link>
        <ChevronRight size={14} strokeWidth={1.5} />
        <Link
          to={`/?category=${product.category}#catalog`}
          className="hover:text-[#1f1b16]"
        >
          {product.categoryLabel}
        </Link>
        <ChevronRight size={14} strokeWidth={1.5} />
        <span className="truncate text-[#1f1b16]">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-[16px] border border-[#1f1b16]/8 bg-[#efe9df]">
            <img
              src={activeImage || product.imageUrl}
              alt={product.name}
              className="aspect-[3/4] w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {images.map((img, idx) => {
                const selected = activeImage === img;
                return (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`overflow-hidden rounded-[10px] border transition-colors ${
                      selected
                        ? 'border-[#1f1b16] ring-1 ring-[#1f1b16]'
                        : 'border-[#1f1b16]/10 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Details & Purchase Controls */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[12px] text-[#7b7266]">
              {activeVariant.sku} · {product.origin}
            </span>
            <a
              href="#reviews"
              className="inline-flex items-center gap-1.5 text-[13px] text-[#5e554a] hover:text-[#1f1b16]"
            >
              <Star size={14} strokeWidth={1.5} className="fill-[#b4532a] text-[#b4532a]" />
              <span className="font-mono tabular-nums text-[#1f1b16]">
                {product.ratingAvg.toFixed(1)}
              </span>
              <span className="tabular-nums">
                ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </a>
          </div>

          <h1
            className="mt-3 text-[34px] font-normal leading-[1.1] tracking-[-0.02em] text-[#1f1b16] sm:text-[42px]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {product.name}
          </h1>

          <p className="mt-2 text-[16px] text-[#5e554a]">{product.subtitle}</p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-mono text-[26px] font-medium tabular-nums text-[#1f1b16]">
              {formatMoney(activeVariant.priceCents)}
            </span>
            {outOfStock ? (
              <span className="font-mono text-[12px] text-[#dc2626]">
                Currently sold out
              </span>
            ) : activeVariant.stock <= 5 ? (
              <span className="font-mono text-[12px] text-[#b4532a]">
                Only {activeVariant.stock} remaining
              </span>
            ) : (
              <span className="font-mono text-[12px] text-[#16a34a]">
                In stock ({activeVariant.stock} ready)
              </span>
            )}
          </div>

          <p className="mt-5 text-[15px] leading-[1.65] text-[#5e554a]">
            {product.description}
          </p>

          {/* Variant Selector */}
          <div className="mt-7 border-t border-[#1f1b16]/8 pt-6">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-[#1f1b16]">Finish / Edition</span>
              <span className="text-[#5e554a]">{activeVariant.label}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const selected = v.id === activeVariant.id;
                const soldOut = v.stock <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity((q) => Math.max(1, Math.min(q, Math.max(1, v.stock))));
                    }}
                    className={`inline-flex h-10 items-center gap-2 rounded-[8px] border px-4 text-[13px] transition-colors duration-150 ${
                      selected
                        ? 'border-[#1f1b16] bg-[#efe9df] font-medium text-[#1f1b16]'
                        : 'border-[#1f1b16]/12 bg-[#fdfbf7] text-[#5e554a] hover:border-[#1f1b16]/30 hover:text-[#1f1b16]'
                    } ${soldOut ? 'opacity-55' : ''}`}
                  >
                    {v.colorHex && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    )}
                    <span>{v.label}</span>
                    {soldOut && <span className="text-[11px] opacity-75">· Out</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Bag */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-[8px] border border-[#1f1b16]/14 bg-[#fdfbf7]">
              <button
                type="button"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="inline-flex h-11 w-10 items-center justify-center text-[#5e554a] hover:text-[#1f1b16] disabled:opacity-35"
                aria-label="Decrease quantity"
              >
                <Minus size={15} strokeWidth={1.5} />
              </button>
              <span className="w-10 text-center font-mono text-[14px] tabular-nums text-[#1f1b16]">
                {quantity}
              </span>
              <button
                type="button"
                disabled={outOfStock || quantity >= activeVariant.stock}
                onClick={() =>
                  setQuantity((q) => Math.min(activeVariant.stock, q + 1))
                }
                className="inline-flex h-11 w-10 items-center justify-center text-[#5e554a] hover:text-[#1f1b16] disabled:opacity-35"
                aria-label="Increase quantity"
              >
                <Plus size={15} strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, activeVariant, quantity, true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[8px] bg-[#1f1b16] px-6 text-[14px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {outOfStock
                ? 'Out of stock'
                : `Add to bag · ${formatMoney(activeVariant.priceCents * quantity)}`}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-[8px] border transition-colors ${
                saved
                  ? 'border-[#b4532a]/30 bg-[#b4532a]/10 text-[#b4532a]'
                  : 'border-[#1f1b16]/14 bg-[#fdfbf7] text-[#5e554a] hover:text-[#1f1b16]'
              }`}
              aria-label={saved ? 'Remove from saved' : 'Save object'}
            >
              <Heart size={18} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Fulfillment notes */}
          <div className="mt-6 grid gap-3 rounded-[12px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2 text-[13px] text-[#5e554a]">
              <Truck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#1f1b16]" />
              <span>Ships double-boxed in molded pulp within 48 hours</span>
            </div>
            <div className="flex items-start gap-2 text-[13px] text-[#5e554a]">
              <ShieldCheck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#1f1b16]" />
              <span>30-day studio returns and breakage replacement</span>
            </div>
          </div>

          {/* Specs & Care */}
          <div className="mt-8 border-t border-[#1f1b16]/8 pt-6">
            <h2 className="text-[14px] font-medium text-[#1f1b16]">
              Specifications &amp; care
            </h2>
            <dl className="mt-3 divide-y divide-[#1f1b16]/8 border-y border-[#1f1b16]/8 text-[13px]">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#7b7266]">Material</dt>
                <dd className="text-right text-[#1f1b16]">{product.material}</dd>
              </div>
              {product.specs.map((spec) => (
                <div key={spec.label} className="flex justify-between gap-4 py-3">
                  <dt className="text-[#7b7266]">{spec.label}</dt>
                  <dd className="text-right tabular-nums text-[#1f1b16]">
                    {spec.value}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-3">
                <dt className="shrink-0 text-[#7b7266]">Care</dt>
                <dd className="text-right text-[#5e554a]">{product.careNote}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section
        id="reviews"
        className="mt-20 border-t border-[#1f1b16]/8 pt-14"
      >
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              className="text-[26px] font-normal tracking-[-0.02em] text-[#1f1b16]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Customer notes
            </h2>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-[36px] font-medium tabular-nums text-[#1f1b16]">
                {product.ratingAvg.toFixed(1)}
              </span>
              <span className="text-[14px] text-[#5e554a]">
                out of 5 · {product.reviewCount}{' '}
                {product.reviewCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {/* Rating breakdown */}
            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingBreakdown[star - 1];
                const pct =
                  reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-[12px]">
                    <span className="w-8 font-mono tabular-nums text-[#5e554a]">
                      {star} ★
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1f1b16]/8">
                      <div
                        className="h-full rounded-full bg-[#b4532a]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono tabular-nums text-[#7b7266]">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Write a review form */}
            <form
              onSubmit={handleSubmitReview}
              className="mt-8 rounded-[12px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-5"
            >
              <h3 className="text-[14px] font-medium text-[#1f1b16]">
                Write a review
              </h3>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[12px] text-[#5e554a]">Rating</label>
                  <div className="mt-1.5 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} stars`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#1f1b16]/10 bg-[#f7f4ee]"
                      >
                        <Star
                          size={15}
                          strokeWidth={1.5}
                          className={
                            value <= rating
                              ? 'fill-[#b4532a] text-[#b4532a]'
                              : 'text-[#7b7266]'
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="review-author" className="block text-[12px] text-[#5e554a]">
                    Your name
                  </label>
                  <input
                    id="review-author"
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Alex M."
                    className="mt-1 h-9 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                  />
                </div>

                <div>
                  <label htmlFor="review-title" className="block text-[12px] text-[#5e554a]">
                    Headline
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    required
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Fits cleanly in daily rotation"
                    className="mt-1 h-9 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                  />
                </div>

                <div>
                  <label htmlFor="review-body" className="block text-[12px] text-[#5e554a]">
                    Notes
                  </label>
                  <textarea
                    id="review-body"
                    required
                    rows={3}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder="Share how the finish, size, or weight works for you"
                    className="mt-1 w-full rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] p-3 text-[13px] text-[#1f1b16]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="h-9 w-full rounded-[8px] bg-[#1f1b16] text-[13px] font-medium text-[#fdfbf7] transition-colors hover:bg-[#332c24] disabled:opacity-50"
                >
                  {submittingReview ? 'Submitting...' : 'Publish review'}
                </button>

                {reviewMsg && (
                  <p className="text-[12px] text-[#b4532a]">{reviewMsg}</p>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-8">
            {reviews.length === 0 ? (
              <div className="rounded-[12px] border border-[#1f1b16]/8 bg-[#fdfbf7] p-8 text-center text-[14px] text-[#5e554a]">
                No reviews yet. Be the first to share a note on this piece.
              </div>
            ) : (
              <ul className="divide-y divide-[#1f1b16]/8">
                {reviews.map((rev) => (
                  <li key={rev.id} className="py-6 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              strokeWidth={1.5}
                              className={
                                i < rev.rating
                                  ? 'fill-[#b4532a] text-[#b4532a]'
                                  : 'text-[#1f1b16]/20'
                              }
                            />
                          ))}
                        </div>
                        <span className="text-[14px] font-medium text-[#1f1b16]">
                          {rev.title}
                        </span>
                      </div>

                      <span className="font-mono text-[12px] text-[#7b7266]">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 text-[14px] leading-relaxed text-[#5e554a]">
                      {rev.body}
                    </p>

                    <div className="mt-2.5 flex items-center gap-2 text-[12px] text-[#7b7266]">
                      <span>{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[#16a34a]">
                          <Check size={12} strokeWidth={1.8} />
                          Verified studio owner
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Related Objects */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-[#1f1b16]/8 pt-14">
          <h2
            className="text-[26px] font-normal tracking-[-0.02em] text-[#1f1b16]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Pairs well with
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
