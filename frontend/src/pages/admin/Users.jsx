import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../constants/roles';
import useDebounce from '../../hooks/useDebounce';
import { useAdminUsers, useUpdateUserRole, useUpdateUserStatus } from '../../hooks/useAdmin';
import Pagination from '../../components/ui/Pagination';
import ErrorMessage from '../../components/ui/ErrorMessage';
import CreateUserModal from '../../components/admin/CreateUserModal';

const LIMIT = 10;

const roleStyle = {
  admin: 'bg-rose-50 text-[#ec1346] ring-rose-200',
  wholesaler: 'bg-sky-50 text-sky-700 ring-sky-200',
  customer: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const statusStyle = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  suspended: 'bg-red-50 text-red-700 ring-red-200',
};

const btn =
  'rounded-lg px-2.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40';

const errorMessage = (err, fallback) => err?.response?.data?.message || fallback;

export default function AdminUsers({
  fixedRole = '',
  title = 'Users',
  subtitle = 'Create accounts, approve wholesalers and manage access.',
}) {
  const { user: me } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput);
  const [role, setRole] = useState(fixedRole);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, role, status]);

  const effectiveRole = fixedRole || role;
  const { data, isLoading, error } = useAdminUsers({
    page,
    limit: LIMIT,
    search,
    role: effectiveRole,
    status,
  });

  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();
  const busy = updateRole.isPending || updateStatus.isPending;

  const changeRole = (u, value) => {
    if (value === u.role) return;
    if (!window.confirm(`Change ${u.name} from ${u.role} to ${value}?`)) return;
    updateRole.mutate(
      { id: u.id, role: value },
      {
        onSuccess: () => toast.success('Role updated'),
        onError: (err) => toast.error(errorMessage(err, 'Failed to update role')),
      }
    );
  };

  const changeStatus = (u, value, message, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    updateStatus.mutate(
      { id: u.id, status: value },
      {
        onSuccess: () => toast.success(message),
        onError: (err) => toast.error(errorMessage(err, 'Failed to update status')),
      }
    );
  };

  if (error) return <ErrorMessage error={error} />;

  const users = data?.users ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec1346] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#c90f3a]"
        >
          <Plus size={18} /> Add user
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[#ec1346] focus:ring-2 focus:ring-rose-200 lg:max-w-sm"
          />

          {!fixedRole && (
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm capitalize outline-none focus:border-[#ec1346]"
            >
              <option value="">All roles</option>
              {Object.values(ROLES).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          )}

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ec1346]"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending approval</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))}

              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              )}

              {!isLoading &&
                users.map((u) => {
                  const isMe = u.id === me.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
                          {u.name} {isMe && <span className="text-xs text-slate-400">(you)</span>}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${roleStyle[u.role]}`}>
                          {u.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${statusStyle[u.status]}`}>
                          {u.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {u.status === 'pending' && (
                            <>
                              <button
                                disabled={busy}
                                onClick={() => changeStatus(u, 'active', `${u.name} approved`)}
                                className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}
                              >
                                Approve
                              </button>
                              <button
                                disabled={busy}
                                onClick={() =>
                                  changeStatus(u, 'suspended', `${u.name} rejected`, `Reject ${u.name}?`)
                                }
                                className={`${btn} text-red-600 hover:bg-red-50`}
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {u.status === 'active' && (
                            <button
                              disabled={busy || isMe}
                              onClick={() =>
                                changeStatus(
                                  u,
                                  'suspended',
                                  `${u.name} suspended`,
                                  `Suspend ${u.name}? They will lose access immediately.`
                                )
                              }
                              className={`${btn} text-red-600 hover:bg-red-50`}
                            >
                              Suspend
                            </button>
                          )}

                          {u.status === 'suspended' && (
                            <button
                              disabled={busy}
                              onClick={() => changeStatus(u, 'active', `${u.name} reactivated`)}
                              className={`${btn} text-emerald-700 hover:bg-emerald-50`}
                            >
                              Reactivate
                            </button>
                          )}

                          <select
                            value={u.role}
                            disabled={isMe || busy}
                            onChange={(e) => changeRole(u, e.target.value)}
                            title={isMe ? 'You cannot change your own role' : 'Change role'}
                            className="ml-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs capitalize outline-none focus:border-[#ec1346] disabled:opacity-50"
                          >
                            {Object.values(ROLES).map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="px-5 pb-4">
          <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
        </div>
      </div>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultRole={fixedRole || ROLES.WHOLESALER}
      />
    </div>
  );
}