import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  History,
  Package,
  PackagePlus,
  PackageX,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import {
  useDeactivateProduct,
  useProducts,
  useSetProductActive,
} from '../../hooks/useProducts';
import { getErrorMessage } from '../../api/axios';
import { formatCurrency } from '../../utils/format';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import ErrorMessage from '../../components/ui/ErrorMessage';
import Pagination from '../../components/ui/Pagination';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ProductImage from '../../components/ui/ProductImage';
import ProductFormModal from '../../components/wholesaler/ProductFormModal';
import StockModal from '../../components/wholesaler/StockModal';
import StockHistoryModal from '../../components/wholesaler/StockHistoryModal';

const LIMIT = 10;
const LOW_STOCK = 10; // same threshold as the admin overview

function StockBadge({ qty }) {
  if (qty === 0) return <Badge tone="red">Out of stock</Badge>;
  if (qty <= LOW_STOCK) return <Badge tone="amber">Low: {qty}</Badge>;
  return <Badge tone="green">{qty} in stock</Badge>;
}

function IconButton({ label, onClick, disabled, tone = 'default', children }) {
  const tones = {
    default: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800',
    danger: 'text-red-500 hover:bg-red-50',
    success: 'text-emerald-600 hover:bg-emerald-50',
  };
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg bg-transparent p-2 transition disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export default function ManageProducts() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  // Wholesalers start on their own products. Admins start on everything.
  const [mine, setMine] = useState(!isAdmin);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const { data, isLoading, isFetching, error } = useProducts({
    page,
    limit: LIMIT,
    search: search || undefined,
    status: status || undefined,
    mine: mine ? 'true' : undefined,
  });

  const deactivate = useDeactivateProduct();
  const setActive = useSetProductActive();

  const products = data?.products ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(Math.ceil(total / LIMIT), 1);

  const stats = useMemo(
    () => ({
      low: products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= LOW_STOCK).length,
      out: products.filter((p) => p.is_active && p.stock_quantity === 0).length,
    }),
    [products]
  );

  const canModify = (p) => isAdmin || p.wholesaler_id === user.id;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmDeactivate = async () => {
    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      toast.success('Product deactivated');
      setDeactivateTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not deactivate the product'));
    }
  };

  const reactivate = async (p) => {
    try {
      await setActive.mutateAsync({ id: p.id, isActive: true });
      toast.success(`${p.name} is back on sale`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reactivate the product'));
    }
  };

  const tab = (active) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${
      active
        ? 'bg-white text-blue-600 shadow-sm hover:bg-white'
        : 'bg-transparent text-slate-600 hover:bg-slate-200'
    }`;

  const resetPage = (fn) => (e) => {
    fn(e.target.value);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={
          isAdmin
            ? 'Every product in the store, with the wholesaler who owns it.'
            : 'Add products, keep stock accurate and manage photos.'
        }
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} /> Add product
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Products found" value={total} icon={Package} tone="blue" />
        <StatCard label="Low stock (this page)" value={stats.low} icon={AlertTriangle} tone="amber" />
        <StatCard label="Out of stock (this page)" value={stats.out} icon={PackageX} tone="red" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              className={tab(mine)}
              onClick={() => {
                setMine(true);
                setPage(1);
              }}
            >
              Mine
            </button>
            <button
              type="button"
              className={tab(!mine)}
              onClick={() => {
                setMine(false);
                setPage(1);
              }}
            >
              All
            </button>
          </div>

          <div className="relative flex-1 lg:max-w-sm">
            <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={resetPage(setSearchInput)}
              placeholder="Search by name or SKU"
              className="mt-0 w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <select
            value={status}
            onChange={resetPage(setStatus)}
            className="mt-0 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 lg:w-44"
          >
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>

        {error ? (
          <div className="p-4"><ErrorMessage error={error} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Owner</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading &&
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-5 py-4">
                        <div className="h-8 animate-pulse rounded bg-slate-100" />
                      </td>
                    </tr>
                  ))}

                {!isLoading && products.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={Package}
                        title="No products found"
                        text={
                          search || status
                            ? 'Try a different search or filter.'
                            : mine
                              ? 'You have not added any products yet.'
                              : 'There are no products yet.'
                        }
                        action={
                          !search && !status && (
                            <Button onClick={openCreate}>
                              <Plus size={16} /> Add product
                            </Button>
                          )
                        }
                      />
                    </td>
                  </tr>
                )}

                {!isLoading &&
                  products.map((p) => {
                    const allowed = canModify(p);
                    const why = allowed ? null : 'Not your product';

                    return (
                      <tr key={p.id} className={`hover:bg-slate-50/60 ${p.is_active ? '' : 'opacity-60'}`}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={p.image_url}
                              alt={p.name}
                              iconSize={20}
                              className="h-12 w-12 shrink-0 rounded-lg"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900">{p.name}</p>
                              <p className="text-xs text-slate-500">SKU: {p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {p.wholesaler_id === user.id ? 'You' : p.wholesaler_name || 'Unassigned'}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-800">{formatCurrency(p.price)}</td>
                        <td className="px-5 py-3"><StockBadge qty={p.stock_quantity} /></td>
                        <td className="px-5 py-3">
                          <Badge tone={p.is_active ? 'blue' : 'slate'}>
                            {p.is_active ? 'Active' : 'Deactivated'}
                          </Badge>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end">
                            <IconButton
                              label={why || 'Adjust stock'}
                              disabled={!allowed || !p.is_active}
                              onClick={() => setStockTarget(p)}
                            >
                              <PackagePlus size={18} />
                            </IconButton>
                            <IconButton
                              label={why || 'Stock history'}
                              disabled={!allowed}
                              onClick={() => setHistoryTarget(p)}
                            >
                              <History size={18} />
                            </IconButton>
                            <IconButton
                              label={why || 'Edit product and photos'}
                              disabled={!allowed}
                              onClick={() => openEdit(p)}
                            >
                              <Pencil size={18} />
                            </IconButton>

                            {p.is_active ? (
                              <IconButton
                                label={why || 'Deactivate product'}
                                tone="danger"
                                disabled={!allowed}
                                onClick={() => setDeactivateTarget(p)}
                              >
                                <PowerOff size={18} />
                              </IconButton>
                            ) : (
                              isAdmin && (
                                <IconButton
                                  label="Reactivate product"
                                  tone="success"
                                  disabled={setActive.isPending}
                                  onClick={() => reactivate(p)}
                                >
                                  <Power size={18} />
                                </IconButton>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          noun="products"
          onChange={setPage}
          disabled={isFetching}
        />
      </div>

      <ProductFormModal open={formOpen} onClose={() => setFormOpen(false)} product={editing} />
      <StockModal open={Boolean(stockTarget)} onClose={() => setStockTarget(null)} product={stockTarget} />
      <StockHistoryModal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} product={historyTarget} />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => !deactivate.isPending && setDeactivateTarget(null)}
        onConfirm={confirmDeactivate}
        loading={deactivate.isPending}
        title="Deactivate product"
        confirmLabel="Deactivate"
        message={`Deactivate "${deactivateTarget?.name}"? Customers will no longer see it or be able to order it.${
          isAdmin ? '' : ' Only an admin can reactivate it.'
        }`}
      />
    </div>
  );
}