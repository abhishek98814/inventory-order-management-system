import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import ProductThumb from './ProductThumb';

const LOW_STOCK = 10;

export default function ProductCard({ product, onAdd, onOpen }) {
  const qty = Number(product.stock_quantity) || 0;
  const soldOut = qty <= 0;
  const low = !soldOut && qty <= LOW_STOCK;

  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return undefined;
    const timer = setTimeout(() => setAdded(false), 1200);
    return () => clearTimeout(timer);
  }, [added]);

  const handleAdd = () => {
    if (onAdd(product, 1) !== false) setAdded(true);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onOpen(product)}
        aria-label={`View details for ${product.name}`}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-none bg-slate-50 p-0 hover:bg-slate-50"
      >
        <ProductThumb
          src={product.image_url}
          name={product.name}
          className={`h-full w-full p-2 transition duration-300 group-hover:scale-105 ${
            soldOut ? 'opacity-50 grayscale' : ''
          }`}
        />

        {soldOut && (
          <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-red-600 shadow-sm">
            Sold out
          </span>
        )}
        {low && (
          <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-700 shadow-sm">
            Only {qty} left
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-3.5">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {product.sku}
        </p>
        <button
          type="button"
          onClick={() => onOpen(product)}
          title={product.name}
          className="mt-0.5 block w-full truncate rounded-none bg-transparent p-0 text-left text-sm font-semibold text-slate-900 hover:bg-transparent hover:text-blue-600"
        >
          {product.name}
        </button>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-4 text-slate-500">{product.description}</p>
        )}

        {/* Price and button share one row, pinned to the bottom so all cards line up */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-base font-bold text-slate-900">{formatCurrency(product.price)}</span>

          <button
            type="button"
            disabled={soldOut}
            onClick={handleAdd}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-white transition active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
              added ? 'bg-emerald-600 hover:bg-emerald-600' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {added ? <Check size={14} /> : <Plus size={14} />}
            {soldOut ? 'Sold out' : added ? 'Added' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}