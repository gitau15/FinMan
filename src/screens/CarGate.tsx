import { Check, X, Car } from 'lucide-react';
import { useStore } from '../store/useStore';
import { Card, ScreenHeader, ProgressBar, useMoney, InfoTip } from '../components/ui';

export function CarGate() {
  const money = useMoney();
  const derived = useStore((s) => s.derived)();
  const setAttestation = useStore((s) => s.setAttestation);
  const gate = derived.carGate;

  const attested = gate.criteria.find((c) => c.id === 'attestation')!.pass;

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader title="Car gate" subtitle="Every condition must pass before buying a car." />

      <Card className={gate.pass ? 'bg-emerald-600 text-white' : ''}>
        <div className="flex items-center gap-3">
          <Car size={28} className={gate.pass ? 'text-white' : 'text-slate-400'} />
          <div>
            <div className="text-lg font-bold">{gate.pass ? 'Cleared — you can buy' : `${gate.passed} of ${gate.total} conditions met`}</div>
            <div className={gate.pass ? 'text-sm text-emerald-100' : 'text-sm text-slate-500'}>
              {gate.recommendation === 'dec' ? 'On the December path' : 'On the April path — keep saving'}
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        {gate.criteria.map((c) => (
          <div key={c.id} className="flex items-start gap-3">
            {c.pass ? (
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Check size={15} strokeWidth={3} />
              </span>
            ) : (
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300">
                <X size={15} strokeWidth={3} />
              </span>
            )}
            <div className="flex-1">
              <div className="font-medium">{c.label}</div>
              <div className="text-sm text-slate-500">{c.detail}</div>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <div className="mb-2 flex items-center gap-1">
          <h2 className="font-semibold">Car fund progress</h2>
          <InfoTip text="The car gate requires the full purchase price plus a 1,000 buffer for costs. Reaching 6,500 by week 16 unlocks the December path." />
        </div>
        <div className="mb-1 flex justify-between text-sm text-slate-500">
          <span className="tabular-nums">{money(derived.goals.find((g) => g.id === 'car')!.saved)}</span>
          <span className="tabular-nums">{money(gate.carRequired)}</span>
        </div>
        <ProgressBar
          value={derived.goals.find((g) => g.id === 'car')!.saved}
          max={gate.carRequired}
          tone={gate.criteria.find((c) => c.id === 'carFund')!.pass ? 'green' : 'blue'}
        />
      </Card>

      <Card>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={attested}
            onChange={(e) => setAttestation(21, 'attestation', e.target.checked)}
            className="mt-1 h-5 w-5 rounded accent-emerald-600"
          />
          <span>
            <span className="font-medium">Attestation</span>
            <span className="block text-sm text-slate-500">
              I confirm the business is <strong>not</strong> draining my personal cash.
            </span>
          </span>
        </label>
      </Card>

      {gate.recommendation === 'april' && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          Car fund is below the December threshold. Plan for the April purchase and keep the weekly waterfall pointed at
          the car once the apartment and business are secured.
        </p>
      )}
    </div>
  );
}
