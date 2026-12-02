import { Link } from 'react-router-dom';
import { Boxes } from 'lucide-react';
import FeatureShowcase from './FeatureShowcase';

function Brand({ light = false }) {
  return (
    <Link
      to="/"
      className={`flex items-center gap-2.5 no-underline ${light ? 'text-white' : 'text-slate-900'}`}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
        <Boxes size={20} />
      </span>
      <span className="text-lg font-semibold">StockFlow</span>
    </Link>
  );
}

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: showcase (hidden on small screens) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-blue-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative"><Brand light /></div>
        <div className="relative"><FeatureShowcase /></div>
        <p className="relative text-xs text-blue-200/70">
          Inventory and order management for wholesalers and their customers.
        </p>
      </aside>

      {/* Right: the form */}
      <main className="flex items-center justify-center bg-white p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mb-8 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
          {footer && <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>}
        </div>
      </main>
    </div>
  );
}