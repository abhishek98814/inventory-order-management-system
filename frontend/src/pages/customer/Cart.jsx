import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { usePlaceOrder } from '../../hooks/useOrders';
import { getErrorMessage } from '../../api/axios';
import { formatCurrency } from '../../utils/format';

export default function Cart() {
  const { items, setQuantity, removeItem, clear, total } = useCart();
  const placeOrder = usePlaceOrder();
  const navigate = useNavigate();

  const handlePlaceOrder = () => {
    const payload = items.map(({ productId, quantity }) => ({ productId, quantity }));

    placeOrder.mutate(payload, {
      onSuccess: () => {
        toast.success('Order placed');
        clear();
        navigate('/products'); // changes to /my-orders once that page exists
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  };

  if (items.length === 0) {
    return (
      <div className="card">
        <p>Your cart is empty.</p>
        <Link to="/products" className="text-blue-600">Browse products</Link>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="mb-4 text-xl font-semibold">Your cart</h2>
      <table>
        <thead>
          <tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.productId}>
              <td>{i.name}<div className="text-xs text-slate-500">{i.sku}</div></td>
              <td>{formatCurrency(i.price)}</td>
              <td className="w-28">
                <input
                  type="number"
                  min="1"
                  max={i.stock}
                  value={i.quantity}
                  onChange={(e) => setQuantity(i.productId, e.target.value)}
                />
              </td>
              <td>{formatCurrency(Number(i.price) * i.quantity)}</td>
              <td><button className="danger" onClick={() => removeItem(i.productId)}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex items-center justify-between">
        <strong>Total: {formatCurrency(total)}</strong>
        <button onClick={handlePlaceOrder} disabled={placeOrder.isPending}>
          {placeOrder.isPending ? 'Placing order...' : 'Place order'}
        </button>
      </div>
    </div>
  );
}