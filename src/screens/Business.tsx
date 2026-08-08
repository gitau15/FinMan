import { useState } from 'react';
import { Trash2, AlertTriangle, Coffee } from 'lucide-react';
import { useStore } from '../store/useStore';
import { Card, Badge, Button, Field, ScreenHeader, ProgressBar, Stat, useMoney, InfoTip } from '../components/ui';
import type { Semantic } from '../components/ui';

export function Business() {
  const money = useMoney();
  const config = useStore((s) => s.config);
  const businessLog = useStore((s) => s.businessLog);
  const businessSpend = useStore((s) => s.businessSpend);
  const addBusinessLog = useStore((s) => s.addBusinessLog);
  const deleteBusinessLog = useStore((s) => s.deleteBusinessLog);
  const addBusinessSpend = useStore((s) => s.addBusinessSpend);
  const deleteBusinessSpend = useStore((s) => s.deleteBusinessSpend);
  const derived = useStore((s) => s.derived)();
  const m = derived.business;

  const validationWeeks = config.goals.find((g) => g.id === 'business')!.validationWeeks ?? 8;
  const loggedWeeks = new Set(businessLog.map((l) => l.date.slice(0, 7) + weekOf(l.date))).size;

  const spendTone: Semantic = m.atStopLoss ? 'red' : m.totalSpend >= m.stopLossCap * 0.8 ? 'amber' : 'green';

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader title="Business" subtitle="Juice-vending pilot — track sales, spend against the stop-loss, and unit economics." />

      {/* Stop-loss */}
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <h2 className="font-semibold">Stop-loss cap</h2>
            <InfoTip text="A hard limit on how much you'll invest in the pilot. If spend hits the cap, stop and reassess — don't chase losses." />
          </div>
          <Badge tone={spendTone}>{money(m.totalSpend)} / {money(m.stopLossCap)}</Badge>
        </div>
        <ProgressBar value={m.totalSpend} max={m.stopLossCap} tone={spendTone} />
        {m.atStopLoss && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span><strong>Stop-loss reached.</strong> You've hit the cap. Pause spending and decide whether the pilot is working.</span>
          </div>
        )}
      </Card>

      {/* Unit economics */}
      <Card>
        <h2 className="mb-3 font-semibold">Unit economics</h2>
        <div className="grid grid-cols-2 gap-y-4">
          <Stat label="Profit / cup" value={money(m.grossProfitPerCup)} />
          <Stat label="Weekly profit (proj.)" value={money(m.projectedWeeklyProfit)} />
          <Stat label="Break-even cups" value={Number.isFinite(m.breakEvenCups) ? Math.ceil(m.breakEvenCups).toLocaleString() : '—'} />
          <Stat label="Capture rate" value={`${(m.captureRate * 100).toFixed(2)}%`} />
          <Stat label="Net profit so far" value={money(m.netProfit)} tone={m.netProfit >= 0 ? 'green' : 'red'} />
          <Stat label="Spoilage" value={`${m.spoilagePct.toFixed(0)}%`} tone={m.spoilagePct > 15 ? 'amber' : undefined} />
        </div>
      </Card>

      {/* Validation status */}
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">{validationWeeks}-week validation</h2>
          <Badge tone={loggedWeeks >= validationWeeks ? 'green' : 'blue'}>{loggedWeeks} / {validationWeeks} weeks</Badge>
        </div>
        <ProgressBar value={loggedWeeks} max={validationWeeks} tone={loggedWeeks >= validationWeeks ? 'green' : 'blue'} />
      </Card>

      <SalesForm onAdd={addBusinessLog} />
      {businessLog.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">Sales log</h2>
          <ul className="space-y-2 text-sm">
            {[...businessLog].reverse().map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2">
                <span>
                  <span className="font-medium">{l.date}</span>
                  <span className="block text-xs text-slate-500">
                    {l.cupsSold}/{l.cupsMade} cups · {money(l.revenue - l.costs)} net
                  </span>
                </span>
                <button aria-label="Delete" onClick={() => l.id != null && deleteBusinessLog(l.id)} className="p-1 text-slate-400 hover:text-red-500">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <SpendForm onAdd={addBusinessSpend} atCap={m.atStopLoss} />
      {businessSpend.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">Spend log</h2>
          <ul className="space-y-2 text-sm">
            {[...businessSpend].reverse().map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2">
                <span>
                  <span className="font-medium">{l.item}</span>
                  <span className="block text-xs text-slate-500">{l.date}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums">{money(l.amount)}</span>
                  <button aria-label="Delete" onClick={() => l.id != null && deleteBusinessSpend(l.id)} className="p-1 text-slate-400 hover:text-red-500">
                    <Trash2 size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function weekOf(iso: string): string {
  const d = new Date(iso);
  const onejan = new Date(d.getFullYear(), 0, 1);
  return String(Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7));
}

const today = () => new Date().toISOString().slice(0, 10);

function SalesForm({ onAdd }: { onAdd: (e: { date: string; cupsMade: number; cupsSold: number; revenue: number; costs: number; notes?: string }) => void }) {
  const [date, setDate] = useState(today());
  const [made, setMade] = useState('');
  const [sold, setSold] = useState('');
  const [revenue, setRevenue] = useState('');
  const [costs, setCosts] = useState('');

  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <Coffee size={18} className="text-slate-400" />
        <h2 className="font-semibold">Log daily sales</h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <div />
        <Field label="Cups made" type="number" inputMode="numeric" value={made} onChange={(e) => setMade(e.target.value)} />
        <Field label="Cups sold" type="number" inputMode="numeric" value={sold} onChange={(e) => setSold(e.target.value)} />
        <Field label="Revenue" type="number" inputMode="decimal" value={revenue} onChange={(e) => setRevenue(e.target.value)} />
        <Field label="Costs" type="number" inputMode="decimal" value={costs} onChange={(e) => setCosts(e.target.value)} />
      </div>
      <Button
        className="mt-3 w-full"
        disabled={!made && !sold}
        onClick={() => {
          onAdd({
            date,
            cupsMade: Number(made) || 0,
            cupsSold: Number(sold) || 0,
            revenue: Number(revenue) || 0,
            costs: Number(costs) || 0,
          });
          setMade(''); setSold(''); setRevenue(''); setCosts('');
        }}
      >
        Add sales entry
      </Button>
    </Card>
  );
}

function SpendForm({ onAdd, atCap }: { onAdd: (e: { date: string; item: string; amount: number }) => void; atCap: boolean }) {
  const [date, setDate] = useState(today());
  const [item, setItem] = useState('');
  const [amount, setAmount] = useState('');

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Log spend (against stop-loss)</h2>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Field label="Item" value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. blender" />
      </div>
      <Field label="Amount" type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-2" />
      {atCap && <p className="mt-2 text-xs text-red-500">You've reached the stop-loss cap — think twice before adding more.</p>}
      <Button
        className="mt-3 w-full"
        disabled={!item || !amount}
        onClick={() => {
          onAdd({ date, item, amount: Number(amount) || 0 });
          setItem(''); setAmount('');
        }}
      >
        Add spend
      </Button>
    </Card>
  );
}
