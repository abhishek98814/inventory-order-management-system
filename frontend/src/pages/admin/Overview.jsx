import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  PackageX,
  Store,
  UserCheck,
  UserX,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdminStats } from '../../hooks/useAdmin';
import { formatCurrency } from '../../utils/format';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Loading from '../../components/ui/Loading';
import ErrorMessage from '../../components/ui/ErrorMessage';

const ORDER_SEGMENTS = [
  { key: 'pending', label: 'Pending', color: 'bg-amber-400' },
  { key: 'confirmed', label: 'Confirmed', color: 'bg-blue-500' },
  { key: 'shipped', label: 'Shipped', color: 'bg-emerald-500' },
  { key: 'cancelled', label: 'Cancelled', color: 'bg-red-400' },
];

// One row in the "needs attention" panel. Rows with a count of 0 are not shown.
function AttentionRow({ icon: Icon, tone, text, to, action }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
          <Icon size={18} />
        </div>
        <span className="text-sm text-slate-700">{text}</span>
      </div>
      <Link to={to} className="shrink-0 text-sm font-medium text-blue-600 hover:underline">
        {action}
      </Link>
    </li>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const { data, isLoading, error } = useAdminStats();

  if (isLoading) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { users, products, orders } = data;

  const attention = [
    users.pending_wholesalers > 0 && {
      key: 'pending',
      icon: UserCheck,
      tone: 'bg-blue-50 text-blue-600',
      text: `${users.pending_wholesalers} wholesaler ${users.pending_wholesalers === 1 ? 'application is' : 'applications are'} waiting for approval`,
      to: '/users',
      action: 'Review',
    },
    products.out_of_stock > 0 && {
      key: 'out',
      icon: PackageX,
      tone: 'bg-red-50 text-red-600',
      text: `${products.out_of_stock} active ${products.out_of_stock === 1 ? 'product is' : 'products are'} out of stock`,
      to: '/manage-products',
      action: 'View products',
    },
    products.low_stock > 0 && {
      key: 'low',
      icon: AlertTriangle,
      tone: 'bg-amber-50 text-amber-600',
      text: `${products.low_stock} ${products.low_stock === 1 ? 'product is' : 'products are'} running low on stock`,
      to: '/manage-products',
      action: 'View products',
    },
    users.suspended > 0 && {
      key: 'suspended',
      icon: UserX,
      tone: 'bg-slate-100 text-slate-600',
      text: `${users.suspended} ${users.suspended === 1 ? 'account is' : 'accounts are'} suspended`,
      to: '/users',
      action: 'Manage',
    },
  ].filter(Boolean);

  const orderTotal = orders.total || 1; // avoids dividing by zero when there are no orders

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        subtitle="Here is what is happening across the store."
      />

      {/* Top numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (excl. cancelled)" value={formatCurrency(orders.revenue)} icon={Wallet} tone="green" />
        <StatCard label="Total orders" value={orders.total} icon={ClipboardList} tone="blue" />
        <StatCard label="Active wholesalers" value={users.wholesalers} icon={Store} tone="amber" />
        <StatCard label="Customers" value={users.customers} icon={Users} tone="purple" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Needs attention */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900">Needs attention</h2>
          {attention.length === 0 ? (
            <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              All clear. Nothing needs your attention right now.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {attention.map(({ key, ...row }) => (
                <AttentionRow key={key} {...row} />
              ))}
            </ul>
          )}
        </section>

        {/* Products summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Products</h2>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Boxes size={22} />
            </div>
            <div>
              <p className="text-2xl font-semibold text-slate-900">{products.total}</p>
              <p className="text-sm text-slate-500">in the catalogue</p>
            </div>
          </div>
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Active</dt>
              <dd className="font-medium text-slate-900">{products.active}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Deactivated</dt>
              <dd className="font-medium text-slate-900">{products.inactive}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Low stock</dt>
              <dd className="font-medium text-amber-600">{products.low_stock}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Out of stock</dt>
              <dd className="font-medium text-red-600">{products.out_of_stock}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Order breakdown */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Orders by status</h2>

        {orders.total === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No orders have been placed yet.</p>
        ) : (
          <>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
              {ORDER_SEGMENTS.map(({ key, color }) => (
                <div
                  key={key}
                  className={color}
                  style={{ width: `${(orders[key] / orderTotal) * 100}%` }}
                  title={`${key}: ${orders[key]}`}
                />
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ORDER_SEGMENTS.map(({ key, label, color }) => (
                <li key={key} className="flex items-center gap-2 text-sm">
                  <span className={`h-3 w-3 rounded-full ${color}`} />
                  <span className="text-slate-500">{label}</span>
                  <span className="ml-auto font-semibold text-slate-900">{orders[key]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}