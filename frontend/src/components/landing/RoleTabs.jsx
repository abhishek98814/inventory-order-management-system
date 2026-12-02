import { useState } from 'react';
import { Check, Shield, ShoppingCart, Store } from 'lucide-react';

const TABS = [
  {
    key: 'customer',
    label: 'Customer',
    icon: ShoppingCart,
    blurb: 'Shops, orders and keeps an eye on the delivery.',
    points: [
      'Browse active products with photos',
      'Add to cart and place orders',
      'Follow your own orders',
      'Cancel an order while it is still pending',
    ],
  },
  {
    key: 'wholesaler',
    label: 'Wholesaler',
    icon: Store,
    blurb: 'Runs the catalogue and keeps the shelves accurate.',
    points: [
      'Add and edit your own products',
      'Upload up to five images per product',
      'Adjust stock and see the full history',
      'View customers and their orders',
      'Move orders to confirmed and shipped',
    ],
  },
  {
    key: 'admin',
    label: 'Admin',
    icon: Shield,
    blurb: 'Looks after the people and has the full picture.',
    points: [
      'Everything a wholesaler can do, on any product',
      'Create wholesalers and other users',
      'Change user roles',
      'See every customer and order',
    ],
  },
];

export default function RoleTabs() {
  const [active, setActive] = useState('customer');
  const tab = TABS.find((t) => t.key === active);
  const Icon = tab.icon;

  return (
    <div className="mx-auto max-w-3xl">
      <div role="tablist" className="mx-auto mb-6 flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              active === t.key
                ? 'bg-white text-blue-600 shadow-sm hover:bg-white'
                : 'bg-transparent text-slate-600 hover:bg-slate-200'
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      <div key={active} className="animate-fade-up rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Icon size={22} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{tab.label}</h3>
            <p className="text-sm text-slate-500">{tab.blurb}</p>
          </div>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {tab.points.map((point) => (
            <li key={point} className="flex items-start gap-2 text-sm text-slate-700">
              <Check size={16} className="mt-0.5 shrink-0 text-emerald-500" />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}