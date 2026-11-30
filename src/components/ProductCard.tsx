import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star } from 'lucide-react';
import type { Product } from '../../shared/types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../lib/format.ts';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const firstInStock =
    product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(firstInStock.id);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? firstInStock;
  const saved = isWishlisted(product.id);
  const outOfStock = activeVariant.stock <= 0;
  const lowStock = activeVariant.stock > 0 && activeVariant.stock <= 5;

  const statusText = outOfStock
    ? 'Sold out'
    : lowStock
      ? `${activeVariant.stock} left`
      : product.badge;

  return (
    <article className="group flex flex-col">
      {/* Clean unobstructed studio photograph */}
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[3/4] overflow-hidden rounded-[12px] border border-[#1f1b16]/8 bg-[#efe9df] transition-colors duration-150 group-hover:border-[#1f1b16]/20"
        aria-label={`View ${product.name}`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </Link>

      {/* Structured metadata & controls below the frame */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[12px] leading-4">
            <span className="font-mono text-[#7b7266]">{activeVariant.sku}</span>
            <div className="flex items-center gap-3">
              {statusText && (
                <span
                  className={`font-mono ${
                    outOfStock
                      ? 'text-[#7b7266]'
                      : lowStock
                        ? 'text-[#b4532a]'
                        : 'text-[#5e554a]'
                  }`}
                >
                  {statusText}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[#5e554a]">
                <Star
                  size={12}
                  strokeWidth={1.5}
                  className="fill-[#b4532a] text-[#b4532a]"
                />
                <span className="font-mono tabular-nums">
                  {product.ratingAvg.toFixed(1)}
                </span>
              </span>
            </div>
          </div>

          <div className="mt-1 flex items-start justify-between gap-3">
            <Link
              to={`/product/${product.slug}`}
              className="text-[15px] font-medium leading-snug text-[#1f1b16] transition-colors duration-150 hover:text-[#b4532a]"
            >
              {product.name}
            </Link>
            <span className="shrink-0 font-mono text-[14px] font-medium tabular-nums text-[#1f1b16]">
              {formatMoney(activeVariant.priceCents)}
            </span>
          </div>

          <p className="mt-1 line-clamp-1 text-[13px] leading-5 text-[#5e554a]">
            {product.subtitle}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#1f1b16]/8 pt-3">
          {/* Interactive finish/variant swatches */}
          <div className="flex min-w-0 items-center gap-2" role="group" aria-label="Variants">
            <div className="flex shrink-0 items-center gap-1.5">
              {product.variants.map((variant) => {
                const selected = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    title={`${variant.label}${variant.stock === 0 ? ' (Out of stock)' : ''}`}
                    aria-label={`Select ${variant.label}`}
                    aria-pressed={selected}
                    className={`h-4 w-4 rounded-full border transition-transform duration-150 ease-quiet ${
                      selected
                        ? 'scale-110 border-[#1f1b16] ring-2 ring-[#1f1b16]/20 ring-offset-1 ring-offset-[#f7f4ee]'
                        : 'border-[#1f1b16]/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: variant.colorHex ?? '#d8cebe' }}
                  />
                );
              })}
            </div>
            <span className="truncate text-[12px] text-[#7b7266]">
              {activeVariant.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] transition-colors duration-150 ${
                saved
                  ? 'border-[#b4532a]/25 text-[#b4532a]'
                  : 'text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]'
              }`}
              aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
              aria-pressed={saved}
            >
              <Heart
                size={15}
                strokeWidth={1.5}
                fill={saved ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, activeVariant, 1, true)}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-3 text-[13px] font-medium text-[#1f1b16] transition-colors duration-150 hover:border-[#1f1b16] hover:bg-[#1f1b16] hover:text-[#fdfbf7] disabled:cursor-not-allowed disabled:opacity-45"
              aria-label={`Quick add ${product.name} (${activeVariant.label}) to bag`}
            >
              <Plus size={14} strokeWidth={1.5} />
              <span>{outOfStock ? 'Out' : 'Add'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
