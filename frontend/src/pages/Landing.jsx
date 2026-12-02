import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Boxes, History, Images, Lock, Search, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HOME_BY_ROLE } from '../constants/roles';
import StockRaceDemo from '../components/landing/StockRaceDemo';
import RoleTabs from '../components/landing/RoleTabs';

const FEATURES = [
  { icon: Lock, title: 'Stock that stays correct', text: 'The stock check and the update happen in one database step, so two people can never buy the last item.' },
  { icon: ShieldCheck, title: 'Roles that are enforced', text: 'Permissions are checked on the server for every request, not just hidden in the interface.' },
  { icon: Images, title: 'Product galleries', text: 'Wholesalers add up to five photos per product and choose the cover image.' },
  { icon: History, title: 'A full stock history', text: 'Every change is recorded: who made it, how much, and why.' },
  { icon: Truck, title: 'Clear order stages', text: 'Orders move from pending to confirmed to shipped, and customers can follow along.' },
  { icon: Search, title: 'Quick search', text: 'Find products by name or SKU, with pages that stay fast as the catalogue grows.' },
];

const primaryLink =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700';
const secondaryLink =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50';

function DashboardPreview() {
  const tiles = [
    ['Products', '24', 'bg-blue-50 text-blue-600'],
    ['Low stock', '3', 'bg-amber-50 text-amber-600'],
    ['Orders', '128', 'bg-emerald-50 text-emerald-600'],
  ];
  const rows = [
    ['Wireless Mouse', '100 in stock', 'bg-emerald-50 text-emerald-700'],
    ['Mechanical Keyboard', '50 in stock', 'bg-emerald-50 text-emerald-700'],
    ['Laptop Stand', 'Low: 5', 'bg-amber-50 text-amber-700'],
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-blue-900/10 transition duration-300 hover:-translate-y-1">
      <div className="mb-4 flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {tiles.map(([label, value, tone]) => (
          <div key={label} className={`rounded-xl p-3 ${tone}`}>
            <p className="text-xs opacity-80">{label}</p>
            <p className="text-xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
        {rows.map(([name, stock, tone]) => (
          <div key={name} className="flex items-center justify-between px-3 py-2.5 text-sm">
            <span className="font-medium text-slate-800">{name}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{stock}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();

  // Already logged in: skip the home page
  if (user) return <Navigate to={HOME_BY_ROLE[user.role] || '/login'} replace />;

  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900 no-underline">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Boxes size={20} />
            </span>
            <span className="text-lg font-semibold">StockFlow</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#demo" className="hover:text-slate-900">Live demo</a>
            <a href="#roles" className="hover:text-slate-900">Roles</a>
            <a href="#features" className="hover:text-slate-900">Features</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              Log in
            </Link>
            <Link to="/register" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-blue-50 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Inventory and orders in one place
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Know what you have. Sell what you have.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-600">
              A simple system for wholesalers and their customers. Stock updates the moment an order
              is placed, so nobody ever sells something that is not on the shelf.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={primaryLink}>
                Create an account <ArrowRight size={16} />
              </Link>
              <Link to="/login" className={secondaryLink}>
                Log in
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              <li>Row-level stock locking</li>
              <li>Role-based access</li>
              <li>Full stock history</li>
            </ul>
          </div>

          <DashboardPreview />
        </div>
      </section>

      <section id="demo" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900">Ten customers. Five items. No oversells.</h2>
          <p className="mt-3 text-slate-600">
            This is the problem the whole backend is built around. Press the button and watch what
            happens when ten orders arrive at the same moment.
          </p>
        </div>
        <StockRaceDemo />
      </section>

      <section id="roles" className="scroll-mt-20 bg-slate-50 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900">One system, three kinds of user</h2>
          <p className="mt-3 text-slate-600">Pick a role to see what it can do.</p>
        </div>
        <RoleTabs />
      </section>

      <section id="features" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900">What is inside</h2>
        </div>
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon size={22} />
              </div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-blue-700 px-6 py-14 text-center text-white">
          <h2 className="text-3xl font-bold">Ready to try it?</h2>
          <p className="mx-auto mt-3 max-w-md text-blue-100">
            Create a customer account in under a minute and place your first order.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            Get started <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} StockFlow · Built with Node.js, React and PostgreSQL
      </footer>
    </div>
  );
}