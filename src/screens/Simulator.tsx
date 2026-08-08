import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { Card, Badge, ScreenHeader, Stat, useMoney } from '../components/ui';
import type { Semantic } from '../components/ui';
import { scenarioSimulator, VERDICT_LABELS, type GoalSelection, type Verdict } from '../engine';

const VERDICT_TONE: Record<Verdict, Semantic> = {
  AGGRESSIVE_OK: 'green',
  TIGHT: 'amber',
  DELAY_OR_DOWNSIZE: 'red',
};

export function Simulator() {
  const money = useMoney();
  const config = useStore((s) => s.config);

  const [avg, setAvg] = useState(800);
  const [weeks, setWeeks] = useState(config.planWeeks);
  const [apartment, setApartment] = useState<'full' | 'lean' | 'off'>('full');
  const [business, setBusiness] = useState(true);
  const [car, setCar] = useState<'full' | 'alt' | 'off'>('full');
  const [emergency, setEmergency] = useState(true);

  const selection: GoalSelection = { apartment, business: business ? 'on' : 'off', car, emergency };
  const result = useMemo(() => scenarioSimulator(avg, weeks, selection, config), [avg, weeks, apartment, business, car, emergency, config]);

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader title="Simulator" subtitle="Try different income and goal combinations to see what's achievable." />

      <Card className="space-y-4">
        <Slider label="Average weekly income" value={avg} min={400} max={1200} step={10} onChange={setAvg} format={money} />
        <Slider label="Weeks" value={weeks} min={4} max={52} step={1} onChange={setWeeks} format={(v) => `${v} wk`} />
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Goals in this scenario</h2>
        <Toggle3 label="Apartment" value={apartment} onChange={setApartment} options={['full', 'lean', 'off']} />
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Business</span>
          <Switch on={business} onToggle={() => setBusiness((b) => !b)} />
        </div>
        <Toggle3 label="Car" value={car} onChange={setCar} options={['full', 'alt', 'off']} />
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Emergency top-up</span>
          <Switch on={emergency} onToggle={() => setEmergency((e) => !e)} />
        </div>
      </Card>

      <Card className={`border-2 ${result.verdict === 'AGGRESSIVE_OK' ? 'border-emerald-400' : result.verdict === 'TIGHT' ? 'border-amber-400' : 'border-red-400'}`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Verdict</h2>
          <Badge tone={VERDICT_TONE[result.verdict]}>{VERDICT_LABELS[result.verdict]}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-y-4">
          <Stat label="Capacity" value={money(result.capacity)} />
          <Stat label="Need" value={money(result.goalsNeed)} />
          <Stat label="Required / week" value={money(result.requiredWeekly)} />
          <Stat
            label={result.surplus >= 0 ? 'Surplus' : 'Shortfall'}
            value={money(Math.abs(result.surplus))}
            tone={result.surplus >= 0 ? 'green' : 'red'}
          />
        </div>
        <p className="mt-3 text-sm text-slate-500">
          {result.verdict === 'AGGRESSIVE_OK' && 'Your capacity covers the plan with room to spare.'}
          {result.verdict === 'TIGHT' && `Short by ${money(-result.surplus)}, but you could close it by downsizing (up to ${money(result.downsizeHeadroom)} available).`}
          {result.verdict === 'DELAY_OR_DOWNSIZE' && 'The shortfall is larger than downsizing can cover. Extend the timeline, raise income, or drop a goal.'}
        </p>
      </Card>
    </div>
  );
}

function Slider({
  label, value, min, max, step, onChange, format,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</span>
        <span className="font-bold tabular-nums">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-emerald-600"
      />
    </label>
  );
}

function Toggle3<T extends string>({
  label, value, onChange, options,
}: { label: string; value: T; onChange: (v: T) => void; options: T[] }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
              value === o ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}
