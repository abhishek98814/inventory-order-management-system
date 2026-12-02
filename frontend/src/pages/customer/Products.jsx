import { useState } from 'react';
import toast from 'react-hot-toast';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';
import ErrorMessage from '../../components/ui/ErrorMessage';
import Pagination from '../../components/ui/Pagination';
import ProductCard from '../../components/customer/ProductCard';
import ProductCardSkeleton from '../../components/ui/ProductCardSkeleton';

const PAGE_SIZE = 12;

export default function Products() {
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { addItem } = useCart();

  const { data, isLoading, error } = useProducts({ page, limit: PAGE_SIZE, search });

  const applySearch = (value) => {
    setPage(1);
    setSearch(value.trim());
  };

  const handleSearch = (e) => {
    e.preventDefault();
    applySearch(term);
  };

  const clearSearch = () => {
    setTerm('');
    applySearch('');
  };

  const handleAdd = (product) => {
    addItem(product);
    toast.success(`${product.name} added to cart`);
  };

  const changePage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (error) return <ErrorMessage error={error} />;

  const products = data?.products ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: PAGE_SIZE, total: 0 };
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse our catalogue and add items to your cart.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search by name or SKU"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            {term && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
          >
            Search
          </button>
        </form>
      </div>

      {search && !isLoading && (
        <p className="mb-4 text-sm text-slate-600">
          {pagination.total} result{pagination.total === 1 ? '' : 's'} for{' '}
          <span className="font-semibold text-slate-900">“{search}”</span>
        </p>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading &&
          Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}

        {!isLoading &&
          products.map((p) => <ProductCard key={p.id} product={p} onAdd={handleAdd} />)}
      </div>

      {/* Empty state */}
      {!isLoading && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
          <p className="text-lg font-semibold text-slate-700">No products found</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try a different search term.' : 'Please check back later.'}
          </p>
          {search && (
            <button
              onClick={clearSearch}
              className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {!isLoading && (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={pagination.total}
          onChange={changePage}
        />
      )}
    </div>
  );
}