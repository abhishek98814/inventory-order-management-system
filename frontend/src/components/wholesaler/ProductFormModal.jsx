import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { productService, getErrorMessage } from '../../api/products';

const EMPTY = { name: '', sku: '', description: '', price: '', stockQuantity: '' };

const validate = (f) => {
  const e = {};
  if (!f.name.trim()) e.name = 'Name is required';
  else if (f.name.trim().length > 150) e.name = 'Max 150 characters';

  if (!f.sku.trim()) e.sku = 'SKU is required';
  else if (f.sku.trim().length > 50) e.sku = 'Max 50 characters';

  if (f.price === '' || Number.isNaN(Number(f.price))) e.price = 'Enter a valid price';
  else if (Number(f.price) < 0) e.price = 'Price cannot be negative';

  if (f.stockQuantity === '' || !Number.isInteger(Number(f.stockQuantity)))
    e.stockQuantity = 'Enter a whole number';
  else if (Number(f.stockQuantity) < 0) e.stockQuantity = 'Stock cannot be negative';

  return e;
};

const inputClass = (err) =>
  `mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 ${
    err
      ? 'border-red-400 focus:ring-red-200'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
  }`;

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function ProductFormModal({ open, onClose, product, onSaved }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      product
        ? {
            name: product.name,
            sku: product.sku,
            description: product.description || '',
            price: String(product.price),
            stockQuantity: String(product.stock_quantity),
          }
        : EMPTY
    );
  }, [open, product]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stockQuantity: Number(form.stockQuantity),
    };

    setSaving(true);
    try {
      const saved = isEdit
        ? await productService.update(product.id, payload)
        : await productService.create(payload);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save product'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={saving ? () => {} : onClose} title={isEdit ? 'Edit product' : 'Add product'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Product name" error={errors.name}>
          <input className={inputClass(errors.name)} value={form.name} onChange={set('name')} placeholder="e.g. Basmati Rice 25kg" />
        </Field>

        <Field label="SKU" error={errors.sku}>
          <input className={inputClass(errors.sku)} value={form.sku} onChange={set('sku')} placeholder="e.g. RICE-BAS-25" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Price" error={errors.price}>
            <input type="number" step="0.01" min="0" className={inputClass(errors.price)} value={form.price} onChange={set('price')} placeholder="0.00" />
          </Field>
          <Field label="Stock quantity" error={errors.stockQuantity}>
            <input type="number" step="1" min="0" className={inputClass(errors.stockQuantity)} value={form.stockQuantity} onChange={set('stockQuantity')} placeholder="0" />
          </Field>
        </div>

        <Field label="Description (optional)">
          <textarea rows={3} className={inputClass(false)} value={form.description} onChange={set('description')} placeholder="Short description..." />
        </Field>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60">
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}