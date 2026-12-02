import { formatCurrency } from '../../utils/format';
import { assetUrl, PLACEHOLDER } from '../../utils/assetUrl';

const LOW_STOCK = 10;

function StockBadge({ qty }) {
  if (qty === 0) {
    return (
      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200">
        Out of stock
      </span>
    );
  }
  if (qty <= LOW_STOCK) {
    return (
      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
        Only {qty} left
      </span>
    );
  }
  return (
    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
      In stock
    </span>
  );
}

export default function ProductCard({ product, onAdd }) {
  const outOfStock = product.stock_quantity === 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={assetUrl(product.image_url) || PLACEHOLDER}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
            outOfStock ? 'opacity-60 grayscale' : ''
          }`}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = PLACEHOLDER;
          }}
        />
        <div className="absolute left-3 top-3">
          <StockBadge qty={product.stock_quantity} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{product.sku}</p>
        <h3 className="mt-1 line-clamp-1 text-base font-semibold text-slate-900">{product.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">
          {product.description || 'No description available.'}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xl font-bold text-slate-900">{formatCurrency(product.price)}</span>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAdd(product)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          >
            {outOfStock ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}