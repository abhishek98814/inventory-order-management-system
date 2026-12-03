import { formatCurrency } from '../../utils/format';
import OrderStatusBadge from './OrderStatusBadge';

export default function OrdersTable({ orders, loading, showCustomer = false, amountKey = 'total_amount', amountLabel = 'Total', onView }) {
  const cols = showCustomer ? 7 : 6;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-5 py-3">Order</th>
            {showCustomer && <th className="px-5 py-3">Customer</th>}
            <th className="px-5 py-3">Date</th>
            <th className="px-5 py-3">Items</th>
            <th className="px-5 py-3">{amountLabel}</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading &&
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                <td colSpan={cols} className="px-5 py-4">
                  <div className="h-5 animate-pulse rounded bg-slate-100" />
                </td>
              </tr>
            ))}

          {!loading && orders.length === 0 && (
            <tr>
              <td colSpan={cols} className="px-5 py-16 text-center text-slate-500">
                No orders found.
              </td>
            </tr>
          )}

          {!loading &&
            orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-4 font-medium text-slate-900">#{o.id}</td>
                {showCustomer && <td className="px-5 py-4 text-slate-700">{o.customer_name}</td>}
                <td className="px-5 py-4 text-slate-600">
                  {new Date(o.created_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-4 text-slate-700">{o.item_count}</td>
                <td className="px-5 py-4 font-medium text-slate-900">
                  {formatCurrency(o[amountKey])}
                </td>
                <td className="px-5 py-4"><OrderStatusBadge status={o.status} /></td>
                <td className="px-5 py-4 text-right">
                  <button
                    onClick={() => onView(o.id)}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#ec1346] hover:bg-rose-50"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}