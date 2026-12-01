import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import { productService, getErrorMessage } from '../../api/products';
import ProductFormModal from '../../components/wholesaler/ProductFormModal';
import StockModal from '../../components/wholesaler/StockModal';
import StockHistoryModal from '../../components/wholesaler/StockHistoryModal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

const LIMIT = 10;
const LOW_STOCK = 10;

const money = (v) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(v));

function StatCard({ label, value, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 inline-block rounded-lg px-3 py-1 text-2xl font-semibold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function StockBadge({ qty }) {
  if (qty === 0)
    return <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">Out of stock</span>;
  if (qty <= LOW_STOCK)
    return <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">Low · {qty}</span>;
  return <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{qty} in stock</span>;
}

function ActionButton({ children, onClick, disabled, danger, title }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

export default function WholesalerProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: LIMIT, total: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    productService
      .list({ page, limit: LIMIT, search })
      .then((d) => {
        if (ignore) return;
        setProducts(d.products);
        setPagination(d.pagination);
      })
      .catch((err) => !ignore && toast.error(getErrorMessage(err, 'Failed to load products')))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [page, search, reloadKey]);

  const totalPages = Math.max(Math.ceil(pagination.total / LIMIT), 1);

  const stats = useMemo(
    () => ({
      total: pagination.total,
      low: products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= LOW_STOCK).length,
      out: products.filter((p) => p.is_active && p.stock_quantity === 0).length,
    }),
    [products, pagination.total]
  );

  const canModify = (p) => user.role === 'admin' || p.wholesaler_id === user.id;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await productService.remove(deleteTarget.id);
      toast.success('Product deleted');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete product'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products & Inventory</h1>
          <p className="text-sm text-slate-500">Add, edit and manage your stock.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
        >
          <span className="text-lg leading-none">+</span> Add product
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total products" value={stats.total} tone="indigo" />
        <StatCard label="Low stock (this page)" value={stats.low} tone="amber" />
        <StatCard label="Out of stock (this page)" value={stats.out} tone="red" />
      </div>

      {/* Table card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or SKU..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 sm:max-w-sm"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))}

              {!loading && products.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <p className="text-base font-medium text-slate-700">No products found</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {search ? 'Try a different search.' : 'Click "Add product" to create your first one.'}
                    </p>
                  </td>
                </tr>
              )}

              {!loading &&
                products.map((p) => {
                  const allowed = canModify(p);
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/60 ${!p.is_active ? 'opacity-60' : ''}`}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">SKU: {p.sku}</p>
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-800">{money(p.price)}</td>
                      <td className="px-5 py-4"><StockBadge qty={p.stock_quantity} /></td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            p.is_active ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {p.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <ActionButton disabled={!allowed || !p.is_active} onClick={() => setStockTarget(p)} title={allowed ? 'Adjust stock' : 'Not your product'}>
                            Stock
                          </ActionButton>
                          <ActionButton disabled={!allowed} onClick={() => setHistoryTarget(p)}>
                            History
                          </ActionButton>
                          <ActionButton disabled={!allowed || !p.is_active} onClick={() => openEdit(p)}>
                            Edit
                          </ActionButton>
                          <ActionButton danger disabled={!allowed || !p.is_active} onClick={() => setDeleteTarget(p)}>
                            Delete
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
          <span>
            Page {page} of {totalPages} · {pagination.total} products
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1 || loading}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages || loading}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProductFormModal open={formOpen} onClose={() => setFormOpen(false)} product={editing} onSaved={refresh} />
      <StockModal open={Boolean(stockTarget)} onClose={() => setStockTarget(null)} product={stockTarget} onSaved={refresh} />
      <StockHistoryModal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} product={historyTarget} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Customers will no longer see it.`}
      />
    </div>
  );
}