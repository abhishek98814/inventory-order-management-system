import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { productService, getErrorMessage } from '../../api/products';

const LIMIT = 8;

const reasonLabel = {
  order: 'Customer order',
  cancel: 'Order cancelled',
  manual_update: 'Manual update',
};

export default function StockHistoryModal({ open, onClose, product }) {
  const [page, setPage] = useState(1);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setPage(1);
  }, [open, product?.id]);

  useEffect(() => {
    if (!open || !product) return undefined;
    let ignore = false;
    setLoading(true);
    productService
      .stockHistory(product.id, { page, limit: LIMIT })
      .then((d) => !ignore && setMovements(d.movements))
      .catch((err) => !ignore && toast.error(getErrorMessage(err, 'Failed to load history')))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [open, product, page]);

  return (
    <Modal open={open} onClose={onClose} title={`Stock history${product ? ` — ${product.name}` : ''}`} maxWidth="max-w-2xl">
      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading...</p>
      ) : movements.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">No stock movements yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {movements.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">{reasonLabel[m.reason] || m.reason}</p>
                <p className="text-xs text-slate-500">
                  {m.user_name || 'System'} · {new Date(m.created_at).toLocaleString()}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  m.change > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {m.change > 0 ? `+${m.change}` : m.change}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between">
        <button
          onClick={() => setPage((p) => Math.max(p - 1, 1))}
          disabled={page === 1 || loading}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          ← Newer
        </button>
        <span className="text-sm text-slate-500">Page {page}</span>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={movements.length < LIMIT || loading}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Older →
        </button>
      </div>
    </Modal>
  );
}