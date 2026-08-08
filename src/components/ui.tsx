import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes } from 'react';
import { useState, useId } from 'react';
import { twMerge } from 'tailwind-merge';
import { Info } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatMoney } from '../engine';

/** Format an amount using the configured currency symbol. */
export function useMoney() {
  const symbol = useStore((s) => s.config.currencySymbol);
  return (n: number) => formatMoney(n, symbol);
}

export function Card({
  children,
  className,
  as: As = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
}) {
  return (
    <As
      className={twMerge(
        'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5 dark:bg-slate-900 dark:ring-white/10',
        className,
      )}
    >
      {children}
    </As>
  );
}

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500';
  const variants = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700',
    secondary:
      'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    ghost: 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  return <button className={twMerge(base, variants[variant], className)} {...props} />;
}

export function Field({
  label,
  hint,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label htmlFor={inputId} className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-400">{label}</span>
      <input
        id={inputId}
        className={twMerge(
          'w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-lg text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100',
          className,
        )}
        {...props}
      />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export type Semantic = 'green' | 'amber' | 'red' | 'slate' | 'blue';

const SEMANTIC_STYLES: Record<Semantic, string> = {
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
};

/** Colour is never the only signal — every badge carries a text label. */
export function Badge({ tone = 'slate', children }: { tone?: Semantic; children: ReactNode }) {
  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
        SEMANTIC_STYLES[tone],
      )}
    >
      {children}
    </span>
  );
}

const BAR_COLORS: Record<Semantic, string> = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  slate: 'bg-slate-400',
  blue: 'bg-blue-500',
};

export function ProgressBar({
  value,
  max,
  tone = 'green',
  className,
}: {
  value: number;
  max: number;
  tone?: Semantic;
  className?: string;
}) {
  const pctVal = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={twMerge('h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', className)}
      role="progressbar"
      aria-valuenow={Math.round(pctVal)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={twMerge('h-full rounded-full transition-all', BAR_COLORS[tone])} style={{ width: `${pctVal}%` }} />
    </div>
  );
}

/** Tooltip explaining a rule's "why" — tap or hover to reveal. */
export function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Explain this"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
      >
        <Info size={16} />
      </button>
      {open && (
        <span className="absolute bottom-full left-1/2 z-20 mb-2 w-52 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-normal leading-snug text-white shadow-lg dark:bg-slate-700">
          {text}
        </span>
      )}
    </span>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: Semantic }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div
        className={twMerge(
          'mt-0.5 text-2xl font-bold tabular-nums',
          tone === 'red' && 'text-red-600 dark:text-red-400',
          tone === 'amber' && 'text-amber-600 dark:text-amber-400',
          tone === 'green' && 'text-emerald-600 dark:text-emerald-400',
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-4">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </header>
  );
}
