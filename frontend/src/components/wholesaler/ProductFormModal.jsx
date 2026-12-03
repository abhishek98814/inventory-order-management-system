import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Star, X } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import ImageUpload from '../ui/ImageUpload';
import { productService, getErrorMessage } from '../../api/products';
import { assetUrl } from '../../utils/assetUrl';

const MAX_IMAGES = 5; // same limit as the backend
const EMPTY = { name: '', sku: '', description: '', price: '', stockQuantity: '' };

const validate = (f) => {
  const e = {};
  if (!f.name.trim()) e.name = 'Name is required';
  else if (f.name.trim().length < 2) e.name = 'At least 2 characters';
  else if (f.name.trim().length > 150) e.name = 'Max 150 characters';

  if (!f.sku.trim()) e.sku = 'SKU is required';
  else if (!/^[A-Za-z0-9-]+$/.test(f.sku.trim())) e.sku = 'Letters, numbers and hyphens only';
  else if (f.sku.trim().length > 50) e.sku = 'Max 50 characters';

  const price = Number(f.price);
  if (f.price === '' || Number.isNaN(price)) e.price = 'Enter a valid price';
  else if (price < 0) e.price = 'Price cannot be negative';
  else if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) e.price = 'Max 2 decimal places';

  const stock = Number(f.stockQuantity);
  if (f.stockQuantity === '' || !Number.isInteger(stock)) e.stockQuantity = 'Enter a whole number';
  else if (stock < 0) e.stockQuantity = 'Stock cannot be negative';
  else if (stock > 1000000) e.stockQuantity = 'Too large';

  return e;
};

const inputClass = (err) =>
  `mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 disabled:bg-slate-50 disabled:text-slate-400 ${
    err
      ? 'border-red-400 focus:ring-red-200'
      : 'border-slate-300 focus:border-blue-500 focus:ring-blue-200'
  }`;

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-0 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function Thumb({ src, isCover, busy, onRemove, onMakeCover }) {
  return (
    <div className="group relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      <img src={src} alt="" className="h-full w-full object-cover" />

      {isCover && (
        <span className="absolute left-1 top-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Cover
        </span>
      )}

      <button
        type="button"
        onClick={onRemove}
        disabled={busy}
        aria-label="Remove image"
        className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-1 text-white hover:bg-red-600 disabled:opacity-50"
      >
        <X size={12} />
      </button>

      {onMakeCover && !isCover && (
        <button
          type="button"
          onClick={onMakeCover}
          disabled={busy}
          className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-slate-900/70 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100 disabled:opacity-50"
        >
          <Star size={10} /> Make cover
        </button>
      )}
    </div>
  );
}

export default function ProductFormModal({ open, onClose, product, onSaved }) {
  const isEdit = Boolean(product);
  const queryClient = useQueryClient();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [images, setImages] = useState([]);   // edit mode: images already on the server
  const [pending, setPending] = useState([]); // create mode: files waiting for Save
  const [imageBusy, setImageBusy] = useState(false);

  // Edit mode: the stock the server had when this dialog opened. The change sent on
  // save is (typed value - baseStock), so orders placed in the meantime are kept.
  const [baseStock, setBaseStock] = useState(null);

  // Free the preview URLs when the component goes away
  const pendingRef = useRef([]);
  pendingRef.current = pending;
  useEffect(
    () => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url)),
    []
  );

  const refreshList = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    onSaved?.();
  }, [queryClient, onSaved]);

  // The list only has the cover image and a possibly old stock number.
  // This brings every image, and (when syncStock is true) the current stock.
  const loadProduct = useCallback(async (id, syncStock = false) => {
    try {
      const full = await productService.get(id);
      setImages(full.images || []);
      if (syncStock) {
        setBaseStock(full.stock_quantity);
        setForm((f) => ({ ...f, stockQuantity: String(full.stock_quantity) }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load the product'));
    }
  }, []);

  // Reset every time the dialog opens
  useEffect(() => {
    if (!open) return;
    setErrors({});
    pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    setPending([]);
    setImages([]);
    setBaseStock(null);
    setForm(
      product
        ? {
            name: product.name,
            sku: product.sku,
            description: product.description || '',
            price: String(product.price),
            stockQuantity: String(product.stock_quantity), // replaced by the fresh value below
          }
        : EMPTY
    );
    if (product) loadProduct(product.id, true);
  }, [open, product, loadProduct]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const imageCount = isEdit ? images.length : pending.length;
  const canAddMore = imageCount < MAX_IMAGES;

  // Edit mode: wait for the fresh stock before the field can be typed in
  const stockReady = !isEdit || baseStock !== null;
  const typedStock = Number(form.stockQuantity);
  const stockChange =
    isEdit && baseStock !== null && form.stockQuantity !== '' && Number.isInteger(typedStock)
      ? typedStock - baseStock
      : 0;

  // ----- images -----
  const handleAddImage = async (file) => {
    if (!isEdit) {
      setPending((list) => [...list, { id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }]);
      return;
    }
    setImageBusy(true);
    try {
      await productService.addImage(product.id, file);
      await loadProduct(product.id);
      refreshList();
      toast.success('Image added');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed'));
    } finally {
      setImageBusy(false);
    }
  };

  const handleRemovePending = (id) => {
    setPending((list) => {
      const target = list.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return list.filter((p) => p.id !== id);
    });
  };

  const handleRemoveSaved = async (imageId) => {
    setImageBusy(true);
    try {
      await productService.removeImage(product.id, imageId);
      await loadProduct(product.id);
      refreshList();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove image'));
    } finally {
      setImageBusy(false);
    }
  };

  const handleMakeCover = async (imageId) => {
    setImageBusy(true);
    try {
      await productService.setPrimaryImage(product.id, imageId);
      await loadProduct(product.id);
      refreshList();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not change cover'));
    } finally {
      setImageBusy(false);
    }
  };

  // ----- save -----
  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const base = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      description: form.description.trim(),
      price: Number(form.price),
    };

    setSaving(true);
    try {
      if (isEdit) {
        // 1. The details. The backend ignores stock on this endpoint.
        await productService.update(product.id, base);

        // 2. Stock, sent as a change. The database applies it to the CURRENT value.
        if (stockChange !== 0) {
          try {
            await productService.adjustStock(product.id, stockChange);
            toast.success('Product and stock updated');
          } catch (err) {
            toast.error(
              `Details saved, but stock was not changed: ${getErrorMessage(err, 'try the Stock button')}`
            );
          }
        } else {
          toast.success('Product updated');
        }
      } else {
        const created = await productService.create({
          ...base,
          stockQuantity: Number(form.stockQuantity),
        });

        // The product now has an id, so the images can go up. One at a time, so the
        // first one is saved first and becomes the cover.
        let failed = 0;
        for (const item of pending) {
          try {
            await productService.addImage(created.id, item.file);
          } catch {
            failed += 1;
          }
        }

        if (failed > 0) {
          toast.error(`Product saved, but ${failed} image(s) failed. Add them by editing the product.`);
        } else {
          toast.success('Product created');
        }
      }
      refreshList();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save product'));
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || imageBusy;

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={isEdit ? 'Edit product' : 'Add product'}
      maxWidth="max-w-xl"
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Product name" error={errors.name}>
          <input className={inputClass(errors.name)} value={form.name} onChange={set('name')} placeholder="e.g. Wireless Mouse" />
        </Field>

        <Field label="SKU" error={errors.sku}>
          <input className={inputClass(errors.sku)} value={form.sku} onChange={set('sku')} placeholder="e.g. MOUSE-001" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Price" error={errors.price}>
            <input type="number" step="0.01" min="0" className={inputClass(errors.price)} value={form.price} onChange={set('price')} placeholder="0.00" />
          </Field>
          <Field label={isEdit ? 'Stock' : 'Opening stock'} error={errors.stockQuantity}>
            <input
              type="number"
              step="1"
              min="0"
              className={inputClass(errors.stockQuantity)}
              value={form.stockQuantity}
              onChange={set('stockQuantity')}
              placeholder="0"
              disabled={!stockReady}
            />
          </Field>
        </div>

        {isEdit && stockReady && (
          <p className="-mt-2 text-xs text-slate-500">
            {stockChange === 0
              ? `Current stock is ${baseStock}.`
              : `Current stock is ${baseStock}. Saving applies a change of ${
                  stockChange > 0 ? '+' : ''
                }${stockChange}, so any orders placed meanwhile are kept.`}
          </p>
        )}

        <Field label="Description (optional)">
          <textarea rows={3} className={inputClass(false)} value={form.description} onChange={set('description')} placeholder="Short description..." />
        </Field>

        {/* Images */}
        <div>
          <div className="flex items-center justify-between">
            <label className="mb-0 block text-sm font-medium text-slate-700">
              Images <span className="font-normal text-slate-400">({imageCount}/{MAX_IMAGES})</span>
            </label>
            {canAddMore && (
              <ImageUpload onUpload={handleAddImage} loading={imageBusy} label="Add image" />
            )}
          </div>

          {imageCount === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
              No images yet. The first image you add becomes the cover.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-3">
              {isEdit
                ? images.map((img) => (
                    <Thumb
                      key={img.id}
                      src={assetUrl(img.image_url)}
                      isCover={img.is_primary}
                      busy={imageBusy}
                      onRemove={() => handleRemoveSaved(img.id)}
                      onMakeCover={() => handleMakeCover(img.id)}
                    />
                  ))
                : pending.map((item, index) => (
                    <Thumb
                      key={item.id}
                      src={item.url}
                      isCover={index === 0}
                      busy={saving}
                      onRemove={() => handleRemovePending(item.id)}
                    />
                  ))}
            </div>
          )}
          <p className="mt-2 text-xs text-slate-400">JPEG, PNG or WebP, up to 2 MB each.</p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={imageBusy || !stockReady}>
            {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}