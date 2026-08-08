import { useMemo, useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useNav } from '../store/nav';
import { Button, Card, Field, Badge, ScreenHeader, useMoney, InfoTip } from '../components/ui';
import { allocateWeek, weekIncomeTotal, TIER_LABELS, weekStartDate } from '../engine';
import type { IncomeEntry, WeekRecord } from '../db/db';
import type { Semantic } from '../components/ui';

const TIER_TONE: Record<string, Semantic> = { defensive: 'red', normal: 'blue', windfall: 'green' };

let entryCounter = 0;
const newEntry = (): IncomeEntry => ({ id: `e${Date.now()}-${entryCounter++}`, amount: 0, source: '' });

export function WeeklyCheckin() {
  const money = useMoney();
  const config = useStore((s) => s.config);
  const weeks = useStore((s) => s.weeks);
  const saveWeek = useStore((s) => s.saveWeek);
  const go = useNav((s) => s.go);
  const derived = useStore((s) => s.derived)();

  const currentWeek = derived.currentWeek;
  const existing = weeks.find((w) => w.weekNo === currentWeek);

  const [entries, setEntries] = useState<IncomeEntry[]>(
    existing && existing.incomeEntries.length ? existing.incomeEntries : [newEntry()],
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [overridePriority, setOverridePriority] = useState<string>('');
  const [saved, setSaved] = useState(false);

  const income = useMemo(() => weekIncomeTotal(entries), [entries]);
  const rec = useMemo(
    () => allocateWeek(income, config, { emergencyBalance: derived.emergencyBalance }),
    [income, config, derived.emergencyBalance],
  );

  const priorityGoalId = (overridePriority || derived.activePriorityGoalId || 'apartment') as WeekRecord['priorityGoalId'];
  const priorityGoal = derived.goals.find((g) => g.id === priorityGoalId);

  const belowEmergencyTarget = derived.emergencyBalance < config.emergency.target;
  const skipsEmergency = rec.emergency === 0 && income > config.weeklyLivingBudget;
  const warnEmergency = skipsEmergency && belowEmergencyTarget;

  const setAmount = (id: string, v: string) =>
    setEntries((es) => es.map((e) => (e.id === id ? { ...e, amount: Number(v) || 0 } : e)));
  const setSource = (id: string, v: string) =>
    setEntries((es) => es.map((e) => (e.id === id ? { ...e, source: v } : e)));

  const save = async () => {
    const rec2: WeekRecord = {
      weekNo: currentWeek,
      startDate: weekStartDate(currentWeek, config).toISOString().slice(0, 10),
      incomeEntries: entries.filter((e) => e.amount !== 0 || e.source),
      actualAllocation: { living: rec.living, emergency: rec.emergency, priority: rec.priority, buffer: rec.buffer },
      priorityGoalId,
      notes,
      confirmed: true,
    };
    await saveWeek(rec2);
    setSaved(true);
    setTimeout(() => go('dashboard'), 700);
  };

  return (
    <div className="mx-auto max-w-md p-4 pb-24">
      <ScreenHeader
        title={`Week ${currentWeek} check-in`}
        subtitle={`Log this week's income and confirm the plan. ${TIER_LABELS[rec.tier]} week.`}
      />

      <Card className="mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Income this week</h2>
          <Badge tone={TIER_TONE[rec.tier]}>{TIER_LABELS[rec.tier]}</Badge>
        </div>
        {entries.map((e) => (
          <div key={e.id} className="flex items-end gap-2">
            <Field
              label="Amount"
              type="number"
              inputMode="decimal"
              value={e.amount || ''}
              onChange={(ev) => setAmount(e.id, ev.target.value)}
              className="flex-1"
            />
            <Field
              label="Source"
              value={e.source ?? ''}
              placeholder="optional"
              onChange={(ev) => setSource(e.id, ev.target.value)}
              className="flex-1"
            />
            {entries.length > 1 && (
              <button
                aria-label="Remove entry"
                onClick={() => setEntries((es) => es.filter((x) => x.id !== e.id))}
                className="mb-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        ))}
        <Button variant="ghost" onClick={() => setEntries((es) => [...es, newEntry()])} className="px-2 py-2 text-sm">
          <Plus size={16} /> Add another entry
        </Button>
        <div className="flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
          <span className="text-sm text-slate-500">Total income</span>
          <span className="text-xl font-bold tabular-nums">{money(income)}</span>
        </div>
      </Card>

      <Card className="mb-4">
        <div className="mb-2 flex items-center gap-1">
          <h2 className="font-semibold">Recommended split</h2>
          <InfoTip text="The weekly waterfall: living first, then your emergency contribution, then everything else to your top-priority goal. Windfall weeks cap the goal and set aside a buffer." />
        </div>
        <SplitRow label="Living budget" value={money(rec.living)} />
        <SplitRow
          label="Emergency fund"
          value={money(rec.emergency)}
          note={rec.emergencyCapped ? 'capped at target' : undefined}
        />
        <SplitRow
          label={`Priority — ${priorityGoal?.name ?? 'goal'}`}
          value={money(rec.priority)}
          emphasise
        />
        {rec.buffer > 0 && <SplitRow label="Buffer (discretionary)" value={money(rec.buffer)} />}

        <label className="mt-3 block">
          <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-400">
            Send priority to
          </span>
          <select
            value={priorityGoalId ?? ''}
            onChange={(e) => setOverridePriority(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base dark:border-slate-700 dark:bg-slate-950"
          >
            {derived.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} {g.id === derived.activePriorityGoalId ? '(auto)' : ''}
              </option>
            ))}
          </select>
        </label>

        {warnEmergency && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>
              This split skips your emergency fund while it's still below the {money(config.emergency.target)} target.
              Consider keeping some for emergencies.
            </span>
          </div>
        )}
      </Card>

      <Field
        label="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Anything worth remembering about this week"
      />

      <Button onClick={save} disabled={saved} className="mt-4 w-full">
        {saved ? 'Saved ✓' : existing ? 'Update this week' : 'Confirm & save'}
      </Button>
    </div>
  );
}

function SplitRow({
  label,
  value,
  note,
  emphasise,
}: {
  label: string;
  value: string;
  note?: string;
  emphasise?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={`text-sm ${emphasise ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
        {label}
        {note && <span className="ml-1 text-xs text-slate-400">({note})</span>}
      </span>
      <span className={`tabular-nums ${emphasise ? 'text-lg font-bold' : 'font-medium'}`}>{value}</span>
    </div>
  );
}
