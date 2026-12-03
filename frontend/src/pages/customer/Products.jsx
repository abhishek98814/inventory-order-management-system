import { useState } from 'react';
import toast from 'react-hot-toast';
import { Search, SearchX, X } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorMessage from '../../components/ui/ErrorMessage';
import Pagination from '../../components/ui/Pagination';
import ProductCard from '../../components/customer/ProductCard';
import ProductQuickView from '../../components/customer/ProductQuickView';
import ProductCardSkeleton from '../../components/ui/ProductCardSkeleton';

const PAGE_SIZE = 12;
const GRID = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

export default function Products() {
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [quickView, setQuickView] = useState(null);
  const { addItem } = useCart();

  const { data, isLoading, isFetching, error } = useProducts({
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
  });

  // Returns true or false, so the card knows whether to show its "Added" tick
  const handleAdd = (product, quantity = 1) => {
    try {
      addItem(product, quantity);
      toast.success(quantity > 1 ? `${quantity} × ${product.name} added to cart` : `${product.name} added to cart`);
      return true;
    } catch {
      toast.error('Could not add to cart');
      return false;
    }
  };

  const applySearch = (value) => {
    setPage(1);
    setSearch(value.trim());
  };

  const clearSearch = () => {
    setTerm('');
    applySearch('');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    applySearch(term);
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
    <div>
      {/* The top bar already shows the page title, so the page goes straight to the tools */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search by name or SKU"
              className="mt-0 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            {term && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-transparent p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <Button type="submit" size="lg">Search</Button>
        </form>

        <p className="text-sm text-slate-500">
          <span className="font-semibold text-slate-900">{isLoading ? '...' : pagination.total}</span>{' '}
          {search ? `results for "${search}"` : 'products'}
        </p>
      </div>

      {isLoading && (
        <div className={GRID}>
          {Array.from({ length: 10 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <EmptyState
            icon={SearchX}
            title="No products found"
            text={
              search
                ? 'Nothing matches your search. Try another keyword.'
                : 'There are no products available right now. Please check back later.'
            }
            action={search && <Button onClick={clearSearch}>View all products</Button>}
          />
        </div>
      )}

      {!isLoading && products.length > 0 && (
        <>
          {/* Slightly faded while the next page loads, so it never feels frozen */}
          <div className={`${GRID} transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={handleAdd}
                onOpen={setQuickView}
              />
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={pagination.total}
              noun="products"
              onChange={changePage}
              disabled={isFetching}
            />
          </div>
        </>
      )}

      <ProductQuickView
        product={quickView}
        onClose={() => setQuickView(null)}
        onAdd={handleAdd}
      />
    </div>
  );
}