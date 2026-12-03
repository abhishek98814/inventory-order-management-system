import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import ProductThumb from './ProductThumb';
import { useProduct } from '../../hooks/useProducts';
import { formatCurrency } from '../../utils/format';

const LOW_STOCK = 10;
const MAX_PER_ITEM = 1000; // same limit as the backend validator

const stepButton =
  'rounded-lg border border-slate-300 bg-white p-2.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white';

export default function ProductQuickView({ product, onClose, onAdd }) {
  // The list only has the cover photo. This fetch brings the full gallery and the freshest stock.
  const { data } = useProduct(product?.id);
  const [selected, setSelected] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setSelected(0);
    setQty(1);
  }, [product?.id]);

  if (!product) return null;

  const item = data ?? product;
  const images = data?.images?.length
    ? data.images
    : product.image_url
      ? [{ id: 'cover', image_url: product.image_url }]
      : [];
  const current = images[selected] ?? images[0];

  const stock = Number(item.stock_quantity) || 0;
  const soldOut = stock <= 0;
  const maxQty = Math.max(1, Math.min(stock, MAX_PER_ITEM));
  const safeQty = Math.min(qty, maxQty);

  const handleAdd = () => {
    if (onAdd(item, safeQty) !== false) onClose();
  };

  return (
    <Modal open onClose={onClose} title="Product details" maxWidth="max-w-3xl">
      <div className="grid gap-6 md:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-xl bg-slate-50">
            <ProductThumb
              key={current?.image_url ?? 'none'}
              src={current?.image_url}
              name={item.name}
              textSize="text-7xl"
              className="h-full w-full p-3"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 bg-slate-50 p-0 hover:bg-slate-50 ${
                    i === selected ? 'border-blue-600' : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <ProductThumb
                    key={img.image_url}
                    src={img.image_url}
                    name={item.name}
                    textSize="text-lg"
                    className="h-full w-full p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{item.sku}</p>
          <h3 className="mt-1 text-xl font-semibold text-slate-900">{item.name}</h3>
          <p className="mt-3 text-3xl font-bold text-slate-900">{formatCurrency(item.price)}</p>

          <p
            className={`mt-2 text-sm font-medium ${
              soldOut ? 'text-red-600' : stock <= LOW_STOCK ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {soldOut ? 'Sold out' : stock <= LOW_STOCK ? `Only ${stock} left` : 'In stock'}
          </p>

          {item.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{item.description}</p>
          )}

          <div className="mt-auto space-y-4 border-t border-slate-100 pt-5">
            {!soldOut && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Quantity</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    className={stepButton}
                    disabled={safeQty <= 1}
                    onClick={() => setQty(safeQty - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">{safeQty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    className={stepButton}
                    disabled={safeQty >= maxQty}
                    onClick={() => setQty(safeQty + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            )}

            <Button size="lg" className="w-full" disabled={soldOut} onClick={handleAdd}>
              {soldOut ? 'Sold out' : `Add to cart · ${formatCurrency(Number(item.price) * safeQty)}`}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}