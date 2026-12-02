import { useId } from 'react';


export default function TextField({ label, icon: Icon, error, right, ...props }) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}
        <input
          id={id}
          {...props}
          className={`mt-0 w-full rounded-lg border py-2.5 text-sm outline-none transition focus:ring-2
            ${Icon ? 'pl-10' : 'pl-3'} ${right ? 'pr-11' : 'pr-3'}
            ${
              error
                ? 'border-red-400 focus:ring-red-200'
                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-200'
            }`}
        />
        {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}