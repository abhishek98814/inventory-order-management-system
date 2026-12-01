import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingCart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { NAV_ITEMS } from '../../constants/navigation';
import Avatar from '../ui/Avatar';

const ROLE_BADGE = {
  admin: 'bg-purple-100 text-purple-700',
  wholesaler: 'bg-amber-100 text-amber-700',
  customer: 'bg-emerald-100 text-emerald-700',
};

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();

  // The page title comes from the menu item that matches the current URL
  const items = NAV_ITEMS[user.role] || [];
  const current = items.find((item) => pathname.startsWith(item.to));
  const firstName = user.name.split(' ')[0];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        aria-label="Open menu"
        className="rounded-lg bg-transparent p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
      >
        <Menu size={20} />
      </button>

      <div>
        <h1 className="text-lg font-semibold leading-tight text-slate-900">
          {current?.label ?? 'Dashboard'}
        </h1>
        <p className="hidden text-xs text-slate-500 sm:block">Welcome back, {firstName}</p>
      </div>

      <div className="flex-1" />

      {user.role === 'customer' && (
        <Link
          to="/cart"
          aria-label="Open cart"
          className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <ShoppingCart size={20} />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-semibold text-white">
              {count}
            </span>
          )}
        </Link>
      )}

      <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
        <Avatar name={user.name} className="h-9 w-9 text-sm" />
        <div className="hidden sm:block">
          <p className="text-sm font-medium leading-tight text-slate-900">{user.name}</p>
          <span
            className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${ROLE_BADGE[user.role]}`}
          >
            {user.role}
          </span>
        </div>
      </div>
    </header>
  );
}