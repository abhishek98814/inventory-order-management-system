import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { useAdjustStock } from '../../hooks/useProducts';
import { getErrorMessage } from '../../api/axios';

export default function StockModal({ open, onClose, product }) {
  const [mode, setMode] = useState('add'); // 'add' or 'remove'
  const [amount, setAmount] = useState('');
  const adjust = useAdjustStock();

  useEffect(() => {
    if (open) {
      setMode('add');
      setAmount('');
    }
  }, [open]);

  const qty = Number(amount);
  const valid = Number.isInteger(qty) && qty >= 1 && qty <= 1000000;
  const current = product?.stock_quantity ?? 0;
  const result = valid ? current + (mode === 'add' ? qty : -qty) : current;
  const belowZero = valid && result < 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || belowZero) return;

    try {
      await adjust.mutateAsync({ id: product.id, change: mode === 'add' ? qty : -qty });
      toast.success('Stock updated');
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update stock'));
    }
  };

  const tab = (active) =>
    `flex-1 rounded-lg px-4 py-2 text-sm font-medium transition ${
      active
        ? 'bg-white text-blue-600 shadow-sm hover:bg-white'
        : 'bg-transparent text-slate-600 hover:bg-slate-200'
    }`;

  return (
    <Modal
      open={open}
      onClose={adjust.isPending ? () => {} : onClose}
      title="Adjust stock"
      maxWidth="max-w-sm"
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          <strong className="text-slate-900">{product?.name}</strong>
        </p>

        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
          <button type="button" className={tab(mode === 'add')} onClick={() => setMode('add')}>
            Add stock
          </button>
          <button type="button" className={tab(mode === 'remove')} onClick={() => setMode('remove')}>
            Remove stock
          </button>
        </div>

        <div>
          <label htmlFor="stock-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
            Quantity
          </label>
          <input
            id="stock-amount"
            type="number"
            min="1"
            step="1"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 10"
            className="mt-0 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-500">Current: <strong className="text-slate-900">{current}</strong></span>
          <span className="text-slate-400">→</span>
          <span className="text-slate-500">
            New: <strong className={belowZero ? 'text-red-600' : 'text-slate-900'}>{result}</strong>
          </span>
        </div>

        {belowZero && (
          <p className="text-xs text-red-600">You cannot remove more than the {current} in stock.</p>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={adjust.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={adjust.isPending} disabled={!valid || belowZero}>
            Update stock
          </Button>
        </div>
      </form>
    </Modal>
  );
}