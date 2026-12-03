import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, ShoppingCart, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import useLogout from '../../hooks/useLogout';
import { NAV_ITEMS } from '../../constants/navigation';
import { assetUrl } from '../../utils/assetUrl';
import Avatar from '../ui/Avatar';

const EXTRA_TITLES = { '/profile': 'My profile' };

export default function Topbar({ onMenuClick, showMenu = true }) {
  const { user } = useAuth();
  const cart = useCart();
  const logout = useLogout();
  const { pathname } = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const cartCount = cart.itemCount ?? cart.count ?? 0;

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);

    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const items = NAV_ITEMS[user?.role] || [];
  const current = items.find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`)
  );
  const title = current?.label || EXTRA_TITLES[pathname] || 'Dashboard';

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        {showMenu && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open menu"
            className="rounded-lg bg-transparent p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          >
            <Menu size={20} />
          </button>
        )}

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
          <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
            {greeting}, {firstName}. Welcome back.
          </p>
        </div>
      </div>

      <div className="flex-1" />

      {/* Right: cart (customers only) and the account menu */}
      <div className="flex items-center gap-3 sm:gap-4">
        {user?.role === 'customer' && (
          <Link
            to="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
          >
            <ShoppingCart size={22} strokeWidth={1.8} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>
        )}

        <div className="h-8 w-px bg-slate-200" />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex items-center gap-2.5 rounded-xl bg-transparent px-2 py-1.5 text-left transition hover:bg-slate-100"
          >
            <Avatar name={user?.name} src={assetUrl(user?.avatar_url)} className="h-9 w-9 text-sm" />
            <div className="hidden sm:block">
              <p className="max-w-[150px] truncate text-sm font-semibold text-slate-800">{user?.name}</p>
              <p className="text-xs capitalize text-slate-500">{user?.role}</p>
            </div>
            <ChevronDown
              size={16}
              className={`hidden text-slate-400 transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
            >
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>

              <div className="p-1.5">
                <Link
                  to="/profile"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <User size={16} />
                  My profile
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="flex w-full items-center gap-2.5 rounded-lg bg-transparent px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}