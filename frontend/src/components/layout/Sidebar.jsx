import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Boxes, LogOut, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS } from '../../constants/navigation';
import { assetUrl } from '../../utils/assetUrl';
import Avatar from '../ui/Avatar';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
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
      {/* Dark backdrop behind the sidebar on mobile */}
      {open && (
        <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-slate-900 text-slate-300
          transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Boxes size={20} />
            </div>
            <span className="text-lg font-semibold text-white">StockFlow</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md bg-transparent p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Links, grouped under small headings */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {Object.entries(groups).map(([name, groupItems]) => (
            <div key={name} className="mb-5">
              <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {name}
              </p>
              <ul className="space-y-1">
                {groupItems.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`
                      }
                    >
                      <Icon size={18} />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Signed-in user and logout */}
        <div className="border-t border-slate-800 p-3">
          <Link
            to="/profile"
            onClick={onClose}
            className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-800"
          >
            <Avatar name={user.name} src={assetUrl(user.avatar_url)} className="h-9 w-9 text-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg bg-transparent px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}