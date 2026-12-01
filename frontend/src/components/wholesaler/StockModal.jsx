import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { productService, getErrorMessage } from '../../api/products';

export default function StockModal({ open, onClose, product, onSaved }) {
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('add'); // add | remove
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount('');
      setMode('add');
    }
  }, [open]);

  if (!product) return null;

  const qty = Number(amount);
  const change = mode === 'add' ? qty : -qty;
  const valid = Number.isInteger(qty) && qty > 0;
  const newStock = product.stock_quantity + (valid ? change : 0);
  const tooLow = valid && newStock < 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || tooLow) return;
    setSaving(true);
    try {
      const updated = await productService.adjustStock(product.id, change);
      toast.success('Stock updated');
      onSaved(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update stock'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Adjust stock" maxWidth="max-w-md">
      <form onSubmit={submit} className="space-y-5">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-900">{product.name}</p>
          <p className="text-xs text-slate-500">{product.sku}</p>
          <p className="mt-2 text-sm text-slate-600">
            Current stock: <span className="font-semibold text-slate-900">{product.stock_quantity}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {['add', 'remove'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === m ? 'bg-white shadow text-slate-900' : 'text-slate-500'
              }`}
            >
              {m === 'add' ? '+ Add stock' : '− Remove stock'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Quantity</label>
          <input
            type="number"
            min="1"
            step="1"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            placeholder="e.g. 50"
          />
          {valid && (
            <p className={`mt-2 text-sm ${tooLow ? 'text-red-600' : 'text-slate-600'}`}>
              {tooLow ? 'Stock cannot go below zero' : <>New stock: <b>{newStock}</b></>}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            Cancel
          </button>
          <button type="submit" disabled={!valid || tooLow || saving} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Updating...' : 'Update stock'}
          </button>
        </div>
      </form>
    </Modal>
  );
}