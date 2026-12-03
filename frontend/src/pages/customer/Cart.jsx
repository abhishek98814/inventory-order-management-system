import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { usePlaceOrder } from '../../hooks/useOrders';
import { getErrorMessage } from '../../api/axios';
import { formatCurrency } from '../../utils/format';
import PageHeader from '../../components/ui/PageHeader';

export default function Cart() {
  const { items, setQuantity, removeItem, clear, total } = useCart();
  const placeOrder = usePlaceOrder();
  const navigate = useNavigate();

  const itemCount = items.reduce((sum, i) => sum + Number(i.quantity), 0);

  const handlePlaceOrder = () => {
    const payload = items.map(({ productId, quantity }) => ({
      productId,
      quantity: Number(quantity),
    }));

    placeOrder.mutate(payload, {
      onSuccess: () => {
        toast.success('Order placed');
        clear();
        navigate('/my-orders');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Your cart" subtitle="Review your items before ordering." />
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#ec1346]">
            <ShoppingCart size={26} />
          </div>
          <p className="mt-4 text-lg font-semibold text-slate-800">Your cart is empty</p>
          <p className="mt-1 text-sm text-slate-500">Add some products to get started.</p>
          <Link
            to="/products"
            className="mt-5 inline-block rounded-xl bg-[#ec1346] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#c90f3a]"
          >
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Your cart" subtitle={`${itemCount} item${itemCount === 1 ? '' : 's'} ready to order.`} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Quantity</th>
                  <th className="px-5 py-3 text-right">Subtotal</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((i) => (
                  <tr key={i.productId}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{i.name}</p>
                      <p className="text-xs text-slate-500">{i.sku}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{formatCurrency(i.price)}</td>
                    <td className="px-5 py-4">
                      <input
                        type="number"
                        min="1"
                        max={i.stock}
                        value={i.quantity}
                        onChange={(e) => setQuantity(i.productId, e.target.value)}
                        className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-[#ec1346] focus:ring-2 focus:ring-rose-200"
                      />
                      {i.stock != null && (
                        <p className="mt-1 text-xs text-slate-400">{i.stock} available</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right font-medium text-slate-900">
                      {formatCurrency(Number(i.price) * Number(i.quantity))}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => removeItem(i.productId)}
                        aria-label={`Remove ${i.name}`}
                        className="rounded-lg bg-transparent p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Items</dt>
              <dd className="font-medium text-slate-900">{itemCount}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base">
              <dt className="font-semibold text-slate-900">Total</dt>
              <dd className="font-bold text-slate-900">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <button
            onClick={handlePlaceOrder}
            disabled={placeOrder.isPending}
            className="mt-6 w-full rounded-xl bg-[#ec1346] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c90f3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {placeOrder.isPending ? 'Placing order...' : 'Place order'}
          </button>

          <button
            onClick={clear}
            disabled={placeOrder.isPending}
            className="mt-2 w-full rounded-xl bg-transparent px-5 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700"
          >
            Clear cart
          </button>

          <Link to="/products" className="mt-3 block text-center text-sm font-medium text-[#ec1346] hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}