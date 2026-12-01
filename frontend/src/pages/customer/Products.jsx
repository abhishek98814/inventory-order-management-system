import { useState } from 'react';
import toast from 'react-hot-toast';
import { useProducts } from '../../hooks/useProducts';
import { useCart } from '../../context/CartContext';
import Loading from '../../components/ui/Loading';
import ErrorMessage from '../../components/ui/ErrorMessage';
import { formatCurrency } from '../../utils/format';

const PAGE_SIZE = 12;

export default function Products() {
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { addItem } = useCart();

  const { data, isLoading, error } = useProducts({ page, limit: PAGE_SIZE, search });

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(term.trim());
  };

  const handleAdd = (product) => {
    addItem(product);
    toast.success(`${product.name} added to cart`);
  };

  if (isLoading) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { products, pagination } = data;
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div>
      <h2 className="mb-4 text-xl font-semibold">Products</h2>

      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search by name or SKU"
        />
        <button type="submit">Search</button>
      </form>

      {products.length === 0 && <p>No products found.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <div key={p.id} className="card !mb-0">
            <h3 className="font-semibold">{p.name}</h3>
            <p className="text-sm text-slate-500">{p.sku}</p>
            {p.description && <p className="mt-2 text-sm">{p.description}</p>}
            <p className="mt-2 text-lg">{formatCurrency(p.price)}</p>
            <p className={`text-sm ${p.stock_quantity === 0 ? 'text-red-600' : 'text-slate-500'}`}>
              {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} in stock`}
            </p>
            <button
              className="mt-3"
              disabled={p.stock_quantity === 0}
              onClick={() => handleAdd(p)}
            >
              Add to cart
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>Page {pagination.page} of {totalPages}</span>
        <button className="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}