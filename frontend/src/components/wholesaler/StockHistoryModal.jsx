import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import ErrorMessage from '../ui/ErrorMessage';
import { useStockHistory } from '../../hooks/useProducts';
import { formatDate } from '../../utils/format';

const LIMIT = 8;

const REASONS = {
  order: 'Customer order',
  cancel: 'Order cancelled',
  manual_update: 'Manual update',
};

export default function StockHistoryModal({ open, onClose, product }) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (open) setPage(1);
  }, [open, product?.id]);

  const { data, isLoading, isFetching, error } = useStockHistory(open ? product?.id : null, {
    page,
    limit: LIMIT,
  });
  const movements = data?.movements ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Stock history${product ? `: ${product.name}` : ''}`}
      maxWidth="max-w-2xl"
    >
      {isLoading && <Loading />}
      {error && <ErrorMessage error={error} />}

      {!isLoading && !error && movements.length === 0 && (
        <p className="py-10 text-center text-sm text-slate-500">No stock movements yet.</p>
      )}

      {movements.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {movements.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">{REASONS[m.reason] || m.reason}</p>
                <p className="text-xs text-slate-500">
                  {m.user_name || 'System'} · {formatDate(m.created_at)}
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
        <Button
          variant="secondary"
          size="sm"
          disabled={page === 1 || isFetching}
          onClick={() => setPage((p) => Math.max(p - 1, 1))}
        >
          Newer
        </Button>
        <span className="text-sm text-slate-500">Page {page}</span>
        <Button
          variant="secondary"
          size="sm"
          disabled={movements.length < LIMIT || isFetching}
          onClick={() => setPage((p) => p + 1)}
        >
          Older
        </Button>
      </div>
    </Modal>
  );
}