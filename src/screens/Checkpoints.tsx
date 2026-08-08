import { Check, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { Card, Badge, ScreenHeader } from '../components/ui';
import type { Semantic } from '../components/ui';
import { checkpointDates } from '../engine';
import type { CheckpointStatus } from '../engine';

const STATUS_TONE: Record<CheckpointStatus, Semantic> = { PASS: 'green', AT_RISK: 'amber', FAIL: 'red' };
const STATUS_LABEL: Record<CheckpointStatus, string> = { PASS: 'Pass', AT_RISK: 'At risk', FAIL: 'Fail' };

export function Checkpoints() {
  const config = useStore((s) => s.config);
  const derived = useStore((s) => s.derived)();
  const dates = checkpointDates(config);

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader
        title="Checkpoints"
        subtitle="Milestone reviews at weeks 4, 8, 12, 16 and 21 — auto-evaluated from your data."
      />
      {derived.checkpoints.map((ck) => {
        const date = dates.find((d) => d.week === ck.week)!;
        const isCurrent = derived.currentWeek >= ck.week;
        return (
          <Card key={ck.week} className={isCurrent ? '' : 'opacity-70'}>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Week {ck.week}</h2>
                <p className="text-sm text-slate-500">{date.label}</p>
              </div>
              <Badge tone={STATUS_TONE[ck.status]}>{STATUS_LABEL[ck.status]}</Badge>
            </div>
            <ul className="space-y-2">
              {ck.criteria.map((c) => (
                <li key={c.id} className="flex items-start gap-2 text-sm">
                  <StatusIcon pass={c.pass} />
                  <span className="flex-1">
                    <span className={c.pass ? '' : 'text-slate-700 dark:text-slate-300'}>{c.label}</span>
                    <span className="block text-xs text-slate-400">{c.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            {ck.path && (
              <div className="mt-3">
                <Badge tone={ck.path === 'dec' ? 'green' : 'amber'}>
                  {ck.path === 'dec' ? 'December path' : 'April path'}
                </Badge>
              </div>
            )}
            {ck.status !== 'PASS' && (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                {ck.remediation}
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function StatusIcon({ pass }: { pass: boolean }) {
  return pass ? (
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
      <Check size={13} strokeWidth={3} />
    </span>
  ) : (
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300">
      <X size={13} strokeWidth={3} />
    </span>
  );
}
