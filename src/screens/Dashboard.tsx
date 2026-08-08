import { useMemo } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { ChevronRight, CalendarClock, TrendingUp } from 'lucide-react';
import { differenceInCalendarDays } from 'date-fns';
import { useStore } from '../store/useStore';
import { useNav } from '../store/nav';
import { Card, Badge, ProgressBar, Stat, useMoney, InfoTip } from '../components/ui';
import type { Semantic } from '../components/ui';
import { TIER_LABELS, movingAverage, nextCheckpoint } from '../engine';

const TIER_TONE: Record<string, Semantic> = { defensive: 'red', normal: 'blue', windfall: 'green' };

export function Dashboard() {
  const money = useMoney();
  const config = useStore((s) => s.config);
  const derived = useStore((s) => s.derived)();
  const go = useNav((s) => s.go);

  const nextCk = nextCheckpoint(config);
  const daysToCk = nextCk ? differenceInCalendarDays(nextCk.date, new Date()) : null;

  const chartData = useMemo(() => {
    const totals = derived.weeklyIncomeTotals;
    const window = config.carGate.avgWindowWeeks;
    return totals.map((w, i) => ({
      name: `W${w.weekNo}`,
      income: w.total,
      avg: Math.round(movingAverage(totals.slice(0, i + 1).map((t) => t.total), window)),
    }));
  }, [derived.weeklyIncomeTotals, config.carGate.avgWindowWeeks]);

  const emergency = derived.emergencyBalance;
  const emergencyTone: Semantic =
    emergency >= config.emergency.target ? 'green' : emergency >= config.emergency.starter ? 'amber' : 'red';

  const activeGoal = derived.goals.find((g) => g.id === derived.activePriorityGoalId);
  const runwayTone: Semantic = derived.runway >= 8 ? 'green' : derived.runway >= 4 ? 'amber' : 'red';

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Week {derived.currentWeek}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">of {config.planWeeks}-week plan</p>
        </div>
        <Badge tone={TIER_TONE[derived.currentTier]}>{TIER_LABELS[derived.currentTier]} · avg {money(derived.avgIncome)}</Badge>
      </header>

      {/* Next action */}
      <button onClick={() => go('checkin')} className="w-full text-left">
        <Card className="bg-emerald-600 text-white ring-emerald-600 dark:bg-emerald-600">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-emerald-100">Next action</div>
              <div className="mt-0.5 text-lg font-bold">Do this week's check-in</div>
              <div className="text-sm text-emerald-100">
                {activeGoal ? `Priority: ${activeGoal.name}` : 'All goals funded 🎉'}
              </div>
            </div>
            <ChevronRight />
          </div>
        </Card>
      </button>

      {/* Key stats */}
      <Card>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-1">
            <Stat label="Runway" value={`${derived.runway} wk`} tone={runwayTone} />
            <InfoTip text="How many weeks your liquid cash covers living costs at your weekly living budget. Higher is safer." />
          </div>
          <Stat label="Liquid cash" value={money(derived.liquidCash)} />
        </div>
      </Card>

      {/* Goals + emergency progress */}
      <Card className="space-y-4">
        <h2 className="font-semibold">Progress</h2>
        <ProgressRow
          label="Emergency fund"
          value={emergency}
          max={config.emergency.target}
          tone={emergencyTone}
          money={money}
        />
        {derived.goals.map((g) => (
          <ProgressRow
            key={g.id}
            label={g.name}
            value={g.saved}
            max={g.activeTarget}
            tone={g.funded ? 'green' : g.id === derived.activePriorityGoalId ? 'blue' : 'slate'}
            money={money}
            badge={g.funded ? 'Funded' : g.id === derived.activePriorityGoalId ? 'Active' : undefined}
          />
        ))}
      </Card>

      {/* Income chart */}
      <Card>
        <div className="mb-2 flex items-center gap-1">
          <TrendingUp size={18} className="text-slate-400" />
          <h2 className="font-semibold">Income & 4-week average</h2>
        </div>
        {chartData.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Log a week to see your income trend.</p>
        ) : (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <RTooltip
                  formatter={(v, n) => [money(Number(v)), n === 'avg' ? '4-wk avg' : 'Income']}
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Line dataKey="avg" stroke="#6366f1" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Secondary screens */}
      <div className="grid grid-cols-3 gap-2">
        <MoreLink label="Checkpoints" onClick={() => go('checkpoints')} />
        <MoreLink label="Car gate" onClick={() => go('cargate')} />
        <MoreLink label="Simulator" onClick={() => go('simulator')} />
      </div>

      {/* Next checkpoint */}
      {nextCk && (
        <button onClick={() => go('checkpoints')} className="w-full text-left">
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CalendarClock className="text-slate-400" />
                <div>
                  <div className="font-semibold">Next checkpoint · Week {nextCk.week}</div>
                  <div className="text-sm text-slate-500">
                    {nextCk.label}
                    {daysToCk !== null && daysToCk >= 0 ? ` · in ${daysToCk} day${daysToCk === 1 ? '' : 's'}` : ''}
                  </div>
                </div>
              </div>
              <ChevronRight className="text-slate-400" />
            </div>
          </Card>
        </button>
      )}
    </div>
  );
}

function MoreLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl bg-white py-3 text-sm font-medium shadow-sm ring-1 ring-slate-900/5 hover:bg-slate-50 dark:bg-slate-900 dark:ring-white/10 dark:hover:bg-slate-800"
    >
      {label}
    </button>
  );
}

function ProgressRow({
  label,
  value,
  max,
  tone,
  money,
  badge,
}: {
  label: string;
  value: number;
  max: number;
  tone: Semantic;
  money: (n: number) => string;
  badge?: string;
}) {
  const badgeTone: Semantic = badge === 'Funded' ? 'green' : 'blue';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-medium">
          {label}
          {badge && <Badge tone={badgeTone}>{badge}</Badge>}
        </span>
        <span className="tabular-nums text-slate-500">
          {money(value)} / {money(max)}
        </span>
      </div>
      <ProgressBar value={value} max={max} tone={tone} />
    </div>
  );
}
