import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Boxes, LogOut, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { NAV_ITEMS } from '../../constants/navigation';
import { assetUrl } from '../../utils/assetUrl';
import Avatar from '../ui/Avatar';

const ROLE_TAGLINE = {
  admin: 'Admin console',
  wholesaler: 'Manage your business',
  customer: 'Shop with us',
};

const CART_PATH = '/cart';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const items = NAV_ITEMS[user.role] || [];

  // { Shop: [items...], Orders: [items...] }, in the order they appear in navigation.js
  const groups = items.reduce((acc, item) => {
    const name = item.group || 'Menu';
    (acc[name] ||= []).push(item);
    return acc;
  }, {});

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Backdrop on mobile */}
      {open && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white
          transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ec1346] text-white shadow-sm">
              <Boxes size={20} />
            </div>
            <div className="leading-tight">
              <p className="text-base font-bold text-slate-900">StockFlow</p>
              <p className="text-xs text-slate-500">{ROLE_TAGLINE[user.role] || ''}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md bg-transparent p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Grouped links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {Object.entries(groups).map(([name, groupItems]) => (
            <div key={name} className="mb-4">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {name}
              </p>
              <ul className="space-y-1">
                {groupItems.map(({ to, label, icon: Icon }) => {
                  const showBadge = to === CART_PATH && itemCount > 0;

                  return (
                    <li key={to}>
                      <NavLink
                        to={to}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-[#ec1346] text-white shadow-sm'
                              : 'text-slate-700 hover:bg-rose-50 hover:text-[#ec1346]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon size={18} />
                            <span className="flex-1">{label}</span>

                            {showBadge && (
                              <span
                                aria-label={`${itemCount} items in cart`}
                                className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none ${
                                  isActive ? 'bg-white text-[#ec1346]' : 'bg-[#ec1346] text-white'
                                }`}
                              >
                                {itemCount > 99 ? '99+' : itemCount}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Signed-in user and logout */}
        <div className="border-t border-slate-200 p-3">
          <Link
            to="/profile"
            onClick={onClose}
            className="mb-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50"
          >
            <Avatar name={user.name} src={assetUrl(user.avatar_url)} className="h-9 w-9 text-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl bg-transparent px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-[#ec1346]"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}