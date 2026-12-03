import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useOrders } from '../../hooks/useOrders';
import { ORDER_STATUSES } from '../../constants/roles';
import PageHeader from '../../components/ui/PageHeader';
import Pagination from '../../components/ui/Pagination';
import ErrorMessage from '../../components/ui/ErrorMessage';
import OrdersTable from '../../components/orders/OrdersTable';
import OrderDetailModal from '../../components/orders/OrderDetailModal';

const LIMIT = 10;

export default function StaffOrders() {
  const { user } = useAuth();
  const isWholesaler = user.role === 'wholesaler';

  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [viewId, setViewId] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const { data, isLoading, error } = useOrders({ page, limit: LIMIT, status });

  if (error) return <ErrorMessage error={error} />;

  const orders = data?.orders ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Orders"
        subtitle={
          isWholesaler
            ? 'Orders containing your products, with customer details.'
            : 'All customer orders.'
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm capitalize outline-none focus:border-[#ec1346]"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <OrdersTable
          orders={orders}
          loading={isLoading}
          showCustomer
          amountKey={isWholesaler ? 'items_total' : 'total_amount'}
          amountLabel={isWholesaler ? 'Your items' : 'Total'}
          onView={setViewId}
        />

        <div className="px-5 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
        </div>
      </div>

      <OrderDetailModal orderId={viewId} role={user.role} onClose={() => setViewId(null)} />
    </div>
  );
}