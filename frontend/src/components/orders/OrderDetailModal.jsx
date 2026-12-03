import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import OrderStatusBadge from './OrderStatusBadge';
import { useCancelOrder, useOrder, useUpdateOrderStatus } from '../../hooks/useOrders';
import { formatCurrency } from '../../utils/format';

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

export default function OrderDetailModal({ orderId, role, onClose }) {
  const { data: order, isLoading, error } = useOrder(orderId);
  const cancel = useCancelOrder();
  const updateStatus = useUpdateOrderStatus();

  const isCustomer = role === 'customer';
  const busy = cancel.isPending || updateStatus.isPending;

  const handleCancel = () => {
    if (!window.confirm(`Cancel order #${order.id}? Stock will be returned.`)) return;
    cancel.mutate(order.id, {
      onSuccess: () => toast.success('Order cancelled'),
      onError: (err) => toast.error(errorText(err, 'Could not cancel order')),
    });
  };

  const handleStatus = (status, message) => {
    updateStatus.mutate(
      { id: order.id, status },
      {
        onSuccess: () => toast.success(message),
        onError: (err) => toast.error(errorText(err, 'Could not update order')),
      }
    );
  };

  const canCancel = order && (isCustomer ? order.status === 'pending' : ['pending', 'confirmed'].includes(order.status));

  return (
    <Modal open={Boolean(orderId)} onClose={onClose} title={order ? `Order #${order.id}` : 'Order'} maxWidth="max-w-2xl">
      {isLoading && <p className="py-10 text-center text-sm text-slate-500">Loading...</p>}
      {error && (
        <p className="py-10 text-center text-sm text-red-600">
          {errorText(error, 'Could not load this order')}
        </p>
      )}

      {order && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrderStatusBadge status={order.status} />
            <p className="text-sm text-slate-500">
              Placed {new Date(order.created_at).toLocaleString()}
            </p>
          </div>

          {!isCustomer && (
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Customer</p>
              <p className="mt-1 font-medium text-slate-900">{order.customer_name}</p>
              <p className="text-slate-600">{order.customer_email}</p>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((i) => (
                  <tr key={i.product_id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{i.name}</p>
                      <p className="text-xs text-slate-500">{i.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{i.quantity}</td>
                    <td className="px-4 py-3 text-slate-700">{formatCurrency(i.unit_price)}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(Number(i.unit_price) * i.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm text-slate-500">
              {role === 'wholesaler' ? 'Total for your items' : 'Order total'}
            </span>
            <span className="text-xl font-bold text-slate-900">
              {formatCurrency(role === 'wholesaler' ? order.items_total : order.total_amount)}
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-2">
            {!isCustomer && order.status === 'pending' && (
              <button
                disabled={busy}
                onClick={() => handleStatus('confirmed', 'Order confirmed')}
                className="rounded-lg bg-[#ec1346] px-4 py-2 text-sm font-medium text-white hover:bg-[#c90f3a] disabled:opacity-50"
              >
                Confirm order
              </button>
            )}
            {!isCustomer && order.status === 'confirmed' && (
              <button
                disabled={busy}
                onClick={() => handleStatus('shipped', 'Order marked as shipped')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Mark as shipped
              </button>
            )}
            {canCancel && (
              <button
                disabled={busy}
                onClick={handleCancel}
                className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Cancel order
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}