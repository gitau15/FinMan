import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Card, Badge, ProgressBar, Button, Field, ScreenHeader, useMoney } from '../components/ui';
import type { Semantic } from '../components/ui';
import type { GoalId, GoalMode } from '../config/types';

export function Goals() {
  const money = useMoney();
  const derived = useStore((s) => s.derived)();

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader title="Goals" subtitle="Funded in order: apartment → business → car. Edit targets and log manual contributions." />
      {derived.goals.map((g) => (
        <GoalCard key={g.id} goalId={g.id} money={money} />
      ))}
    </div>
  );
}

function GoalCard({ goalId, money }: { goalId: GoalId; money: (n: number) => string }) {
  const goal = useStore((s) => s.goals.find((g) => g.id === goalId))!;
  const derivedGoal = useStore((s) => s.derived)().goals.find((g) => g.id === goalId)!;
  const config = useStore((s) => s.config);
  const updateGoal = useStore((s) => s.updateGoal);
  const contributeToGoal = useStore((s) => s.contributeToGoal);

  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(String(goal.target));
  const [contrib, setContrib] = useState('');

  const cfgGoal = config.goals.find((g) => g.id === goalId)!;
  const modes: GoalMode[] = ['full'];
  if (cfgGoal.leanTarget != null) modes.push('lean');
  if (cfgGoal.altTarget != null) modes.push('alt');

  const tone: Semantic = derivedGoal.funded ? 'green' : 'blue';

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{goal.name}</h2>
        <div className="flex items-center gap-2">
          {derivedGoal.securedFlag && <Badge tone="green">Secured</Badge>}
          {derivedGoal.funded ? <Badge tone="green">Funded</Badge> : <Badge tone="slate">{money(derivedGoal.activeTarget - derivedGoal.saved)} to go</Badge>}
        </div>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-sm text-slate-500">
          <span className="tabular-nums">{money(derivedGoal.saved)}</span>
          <span className="tabular-nums">{money(derivedGoal.activeTarget)}</span>
        </div>
        <ProgressBar value={derivedGoal.saved} max={derivedGoal.activeTarget} tone={tone} />
      </div>

      {modes.length > 1 && (
        <div className="flex gap-2">
          {modes.map((m) => (
            <button
              key={m}
              onClick={() => updateGoal(goalId, { mode: m })}
              className={`flex-1 rounded-lg border px-2 py-2 text-sm font-medium capitalize ${
                goal.mode === m
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              {m} · {money(m === 'lean' ? cfgGoal.leanTarget! : m === 'alt' ? cfgGoal.altTarget! : cfgGoal.target)}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" className="px-3 py-2 text-sm" onClick={() => setEditing((e) => !e)}>
          Edit target
        </Button>
        <Button
          variant={derivedGoal.securedFlag ? 'ghost' : 'secondary'}
          className="px-3 py-2 text-sm"
          onClick={() => updateGoal(goalId, { securedFlag: !goal.securedFlag })}
        >
          {goal.securedFlag ? 'Unmark secured' : 'Mark secured'}
        </Button>
        {goalId === 'business' && (
          <Button
            variant={derivedGoal.status === 'funded' ? 'ghost' : 'secondary'}
            className="px-3 py-2 text-sm"
            onClick={() => updateGoal(goalId, { status: goal.status === 'funded' ? 'active' : 'funded' })}
          >
            {goal.status === 'funded' ? 'Mark not launched' : 'Mark launched'}
          </Button>
        )}
      </div>

      {editing && (
        <div className="flex items-end gap-2">
          <Field label="Full target" type="number" value={target} onChange={(e) => setTarget(e.target.value)} className="flex-1" />
          <Button
            className="mb-0 px-3 py-3 text-sm"
            onClick={() => {
              updateGoal(goalId, { target: Number(target) || goal.target });
              setEditing(false);
            }}
          >
            Save
          </Button>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
        <div className="mb-2 flex items-end gap-2">
          <Field
            label="Add manual contribution"
            type="number"
            inputMode="decimal"
            value={contrib}
            onChange={(e) => setContrib(e.target.value)}
            className="flex-1"
          />
          <Button
            className="mb-0 px-3 py-3 text-sm"
            disabled={!contrib}
            onClick={() => {
              contributeToGoal(goalId, Number(contrib) || 0);
              setContrib('');
            }}
          >
            Add
          </Button>
        </div>
        {goal.ledger.length > 0 && (
          <ul className="space-y-1 text-sm">
            {[...goal.ledger].reverse().map((l, i) => (
              <li key={i} className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{l.date}{l.note ? ` · ${l.note}` : ''}</span>
                <span className="tabular-nums">{money(l.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-slate-400">
          Weekly waterfall contributions are added automatically. This ledger is for extra top-ups.
        </p>
      </div>
    </Card>
  );
}
