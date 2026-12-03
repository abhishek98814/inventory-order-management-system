import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAdminProducts } from '../../hooks/useAdmin';
import { useSetProductActive } from '../../hooks/useProducts';
import useDebounce from '../../hooks/useDebounce';
import { assetUrl, PLACEHOLDER } from '../../utils/assetUrl';
import { formatCurrency } from '../../utils/format';
import Pagination from '../../components/ui/Pagination';
import ErrorMessage from '../../components/ui/ErrorMessage';

const LIMIT = 10;

export default function AdminProducts() {
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const { data, isLoading, error } = useAdminProducts({ page, limit: LIMIT, search, status });
  const setActive = useSetProductActive();

  const toggle = (p) => {
    if (p.is_active && !window.confirm(`Deactivate "${p.name}"? Customers will no longer see it.`)) {
      return;
    }
    setActive.mutate(
      { id: p.id, isActive: !p.is_active },
      {
        onSuccess: (updated) =>
          toast.success(updated.is_active ? `${updated.name} is visible again` : `${updated.name} deactivated`),
        onError: (err) => toast.error(err?.response?.data?.message || 'Failed to update product'),
      }
    );
  };

  if (error) return <ErrorMessage error={error} />;

  const products = data?.products ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Moderation</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review every product and hide or restore it for customers.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or SKU..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[#ec1346] focus:ring-2 focus:ring-rose-200 sm:max-w-sm"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ec1346]"
          >
            <option value="">All products</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Wholesaler</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-5 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))}

              {!isLoading && products.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-slate-500">
                    No products found.
                  </td>
                </tr>
              )}

              {!isLoading &&
                products.map((p) => (
                  <tr key={p.id} className={`hover:bg-slate-50/60 ${p.is_active ? '' : 'opacity-70'}`}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={assetUrl(p.image_url) || PLACEHOLDER}
                          alt={p.name}
                          className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = PLACEHOLDER;
                          }}
                        />
                        <div>
                          <p className="font-medium text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-500">SKU: {p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{p.wholesaler_name || '—'}</td>
                    <td className="px-5 py-4 font-medium text-slate-800">{formatCurrency(p.price)}</td>
                    <td className="px-5 py-4 text-slate-700">{p.stock_quantity}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
                          p.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                            : 'bg-slate-100 text-slate-500 ring-slate-200'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        disabled={setActive.isPending}
                        onClick={() => toggle(p)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${
                          p.is_active
                            ? 'text-red-600 hover:bg-red-50'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {p.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
        </div>
      </div>
    </div>
  );
}