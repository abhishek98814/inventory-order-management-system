import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X, Zap } from 'lucide-react';
import Button from '../ui/Button';

const STOCK = 5;
const CUSTOMERS = 10;

export default function StockRaceDemo() {
  const [results, setResults] = useState([]); // 'ok' or 'rejected', in the order they arrive
  const [running, setRunning] = useState(false);
  const timers = useRef([]);

  const sold = results.filter((r) => r === 'ok').length;
  const stock = STOCK - sold;
  const finished = results.length === CUSTOMERS;

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const run = () => {
    clearTimers();
    setResults([]);
    setRunning(true);

    for (let i = 0; i < CUSTOMERS; i += 1) {
      timers.current.push(
        setTimeout(() => {
          setResults((prev) => {
            const soldSoFar = prev.filter((r) => r === 'ok').length;
            return [...prev, soldSoFar < STOCK ? 'ok' : 'rejected'];
          });
          if (i === CUSTOMERS - 1) setRunning(false);
        }, 350 * (i + 1))
      );
    }
  };

  const reset = () => {
    clearTimers();
    setResults([]);
    setRunning(false);
  };

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="sm:w-48">
          <p className="text-sm text-slate-500">Items in stock</p>
          <p className={`text-5xl font-bold ${stock === 0 ? 'text-red-500' : 'text-slate-900'}`}>{stock}</p>
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: STOCK }).map((_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
                  i < stock ? 'bg-emerald-400' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-5">
          {Array.from({ length: CUSTOMERS }).map((_, i) => {
            const result = results[i];
            return (
              <div
                key={i}
                className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition-colors duration-300 ${
                  result === 'ok'
                    ? 'bg-emerald-50 text-emerald-700'
                    : result === 'rejected'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {result === 'ok' && <Check size={12} />}
                {result === 'rejected' && <X size={12} />}
                #{i + 1} {result === 'ok' ? '201' : result === 'rejected' ? '409' : '...'}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button onClick={run} disabled={running}>
          <Zap size={16} /> Send 10 orders at once
        </Button>
        {results.length > 0 && (
          <Button variant="ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </Button>
        )}
      </div>

      {finished && (
        <p className="animate-fade-up mt-5 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Exactly {sold} orders went through and the rest were turned away with a 409. Stock ends at
          0 and never goes below it, because the database checks and reduces stock in one step.
        </p>
      )}
    </div>
  );
}