import { useEffect, useState } from 'react';
import { ClipboardList, PackageCheck, ShieldCheck } from 'lucide-react';

const STOCK_ROWS = [
  { name: 'Wireless Mouse', qty: 100, pct: 85, tone: 'bg-emerald-400' },
  { name: 'Mechanical Keyboard', qty: 50, pct: 50, tone: 'bg-emerald-400' },
  { name: 'Laptop Stand', qty: 5, pct: 10, tone: 'bg-amber-400' },
];

const ROLE_ROWS = [
  ['Admin', 'Users, roles and everything else'],
  ['Wholesaler', 'Own products, stock and customers'],
  ['Customer', 'Browse, order and track'],
];

const ORDER_ROWS = [
  ['#1042', 'Pending', 'bg-amber-400/20 text-amber-200'],
  ['#1041', 'Confirmed', 'bg-blue-400/20 text-blue-200'],
  ['#1040', 'Shipped', 'bg-emerald-400/20 text-emerald-200'],
];

const VISUALS = {
  stock: () => (
    <div className="space-y-3">
      {STOCK_ROWS.map((r) => (
        <div key={r.name}>
          <div className="mb-1 flex justify-between text-xs text-blue-100">
            <span>{r.name}</span>
            <span>{r.qty} in stock</span>
          </div>
          <div className="h-2 rounded-full bg-white/10">
            <div className={`h-2 rounded-full ${r.tone}`} style={{ width: `${r.pct}%` }} />
          </div>
        </div>
      ))}
    </div>
  ),
  roles: () => (
    <div className="space-y-3">
      {ROLE_ROWS.map(([role, text]) => (
        <div key={role} className="flex items-center justify-between text-sm">
          <span className="font-medium">{role}</span>
          <span className="text-xs text-blue-100">{text}</span>
        </div>
      ))}
    </div>
  ),
  orders: () => (
    <div className="space-y-3">
      {ORDER_ROWS.map(([id, status, tone]) => (
        <div key={id} className="flex items-center justify-between text-sm">
          <span className="font-medium">Order {id}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{status}</span>
        </div>
      ))}
    </div>
  ),
};

const SLIDES = [
  {
    icon: PackageCheck,
    title: 'Stock that never lies',
    text: 'Every order checks and reduces stock in one step, so you never sell what you do not have.',
    visual: 'stock',
  },
  {
    icon: ShieldCheck,
    title: 'Built for three roles',
    text: 'Admins, wholesalers and customers each see only what they are allowed to.',
    visual: 'roles',
  },
  {
    icon: ClipboardList,
    title: 'Follow every order',
    text: 'From pending to shipped, with a record of every stock change along the way.',
    visual: 'orders',
  },
];

export default function FeatureShowcase() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = SLIDES[index];
  const Icon = slide.icon;
  const Visual = VISUALS[slide.visual];

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* key makes React replay the fade-in animation on every slide change */}
      <div key={index} className="animate-fade-up min-h-[24rem]">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
          <Icon size={24} />
        </div>
        <h2 className="text-3xl font-bold leading-tight">{slide.title}</h2>
        <p className="mt-3 max-w-md text-blue-100">{slide.text}</p>
        <div className="mt-8 max-w-md rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
          <Visual />
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={`Show: ${s.title}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full p-0 transition-all hover:bg-white ${
              i === index ? 'w-8 bg-white' : 'w-2 bg-white/40'
            }`}
          />
        ))}
      </div>
    </div>
  );
}