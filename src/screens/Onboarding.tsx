import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { useStore } from '../store/useStore';
import { DEFAULT_CONFIG, PRESET_LABELS, cloneConfig } from '../config/defaultConfig';
import type { PlanPreset } from '../config/types';
import { Button, Card, Field, Badge } from '../components/ui';

const PRESETS: PlanPreset[] = ['aggressive', 'balanced', 'defensive'];

export function Onboarding() {
  const completeOnboarding = useStore((s) => s.completeOnboarding);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [symbol, setSymbol] = useState(DEFAULT_CONFIG.currencySymbol);
  const [emergencyStart, setEmergencyStart] = useState(String(DEFAULT_CONFIG.emergency.current));
  const [preset, setPreset] = useState<PlanPreset>('balanced');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const config = cloneConfig(DEFAULT_CONFIG);
    config.planStartDate = startDate;
    config.currencySymbol = symbol || 'u';
    await completeOnboarding({
      config,
      preset,
      emergencyStart: Number(emergencyStart) || 0,
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 p-5 pb-10">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Wallet size={28} />
        </div>
        <h1 className="text-2xl font-bold">Runway 21</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Your 21-week plan for an apartment, a business pilot, and a car — one weekly check-in at a time.
        </p>
      </div>

      <Card className="space-y-4">
        <Field
          label="Plan start date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          hint="Week 1 begins on this date. Checkpoints are computed from here."
        />
        <Field
          label="Currency symbol"
          value={symbol}
          maxLength={3}
          onChange={(e) => setSymbol(e.target.value)}
        />
        <Field
          label="Starting emergency balance"
          type="number"
          inputMode="decimal"
          value={emergencyStart}
          onChange={(e) => setEmergencyStart(e.target.value)}
          hint="How much safety cash you already have."
        />
      </Card>

      <div>
        <h2 className="mb-2 px-1 text-sm font-semibold text-slate-600 dark:text-slate-400">Choose a plan</h2>
        <div className="space-y-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`w-full rounded-2xl border-2 p-4 text-left transition ${
                preset === p
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold">{PRESET_LABELS[p].title}</span>
                {p === 'balanced' && <Badge tone="green">Recommended</Badge>}
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{PRESET_LABELS[p].blurb}</p>
            </button>
          ))}
        </div>
      </div>

      <Button onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Setting up…' : 'Start my plan'}
      </Button>
      <p className="text-center text-xs text-slate-400">
        100% private. All data stays on this device — no account, no servers.
      </p>
    </div>
  );
}
