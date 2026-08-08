import { useEffect, useRef, useState } from 'react';
import { Download, Upload, FileText, Trash2, Moon, Bell, Database } from 'lucide-react';
import { useStore } from '../store/useStore';
import { Card, Button, Field, ScreenHeader, useMoney } from '../components/ui';
import { downloadFile, readFileText, weeksToCSV, storageEstimate, formatBytes } from '../utils/backup';
import { requestNotificationPermission } from '../pwa/notifications';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Settings() {
  const money = useMoney();
  const store = useStore();
  const config = store.config;
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [dataAgeDays, setDataAgeDays] = useState(0);

  useEffect(() => {
    storageEstimate().then(setStorage);
    const first = store.weeks.map((w) => w.startDate).sort()[0];
    if (first) setDataAgeDays(Math.floor((Date.now() - new Date(first).getTime()) / 86400000));
  }, [store.weeks]);

  const exportJSON = async () => {
    const json = await store.exportJSON();
    downloadFile(`runway21-backup-${new Date().toISOString().slice(0, 10)}.json`, json);
    setStatus('Backup exported.');
  };

  const exportCSV = () => {
    downloadFile(`runway21-weeks-${new Date().toISOString().slice(0, 10)}.csv`, weeksToCSV(store.weeks), 'text/csv');
    setStatus('CSV exported.');
  };

  const onImport = async (file: File) => {
    try {
      await store.importJSON(await readFileText(file));
      setStatus('Backup restored.');
    } catch (e) {
      setStatus(`Import failed: ${(e as Error).message}`);
    }
  };

  const toggleNotifications = async () => {
    if (!store.notificationsEnabled) {
      const granted = await requestNotificationPermission();
      await store.setNotifications({ enabled: granted });
      if (!granted) setStatus('Notifications not available or were blocked. On iOS, install the app first (see README).');
    } else {
      await store.setNotifications({ enabled: false });
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4 p-4 pb-24">
      <ScreenHeader title="Settings" subtitle="Everything is editable and stays on this device." />

      {/* Appearance & notifications */}
      <Card className="space-y-4">
        <Row icon={<Moon size={18} />} label="Dark mode">
          <Switch on={store.darkMode} onToggle={() => store.setDarkMode(!store.darkMode)} />
        </Row>
        <Row icon={<Bell size={18} />} label="Weekly reminder">
          <Switch on={store.notificationsEnabled} onToggle={toggleNotifications} />
        </Row>
        {store.notificationsEnabled && (
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-400">Day</span>
              <select
                value={store.reminderDay}
                onChange={(e) => store.setNotifications({ day: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-950"
              >
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </label>
            <Field label="Time" type="time" value={store.reminderTime} onChange={(e) => store.setNotifications({ time: e.target.value })} />
          </div>
        )}
      </Card>

      {/* Plan config */}
      <Card className="space-y-3">
        <h2 className="font-semibold">Plan</h2>
        <Field label="Currency symbol" value={config.currencySymbol} maxLength={3} onChange={(e) => store.updateConfig({ currencySymbol: e.target.value || 'u' })} />
        <Field label="Plan start date" type="date" value={config.planStartDate} onChange={(e) => store.updateConfig({ planStartDate: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Plan weeks" type="number" value={config.planWeeks} onChange={(e) => store.updateConfig({ planWeeks: Number(e.target.value) || 21 })} />
          <Field label="Weekly living budget" type="number" value={config.weeklyLivingBudget} onChange={(e) => store.updateConfig({ weeklyLivingBudget: Number(e.target.value) || 75 })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field
            label="Emergency target"
            type="number"
            value={config.emergency.target}
            onChange={(e) => store.updateConfig({ emergency: { ...config.emergency, target: Number(e.target.value) || 0 } })}
          />
          <Field
            label="Min avg income (car)"
            type="number"
            value={config.carGate.minAvgIncome}
            onChange={(e) => store.updateConfig({ carGate: { ...config.carGate, minAvgIncome: Number(e.target.value) || 0 } })}
          />
        </div>
        <p className="text-xs text-slate-400">Current emergency balance: {money(store.derived().emergencyBalance)}</p>
      </Card>

      {/* Backup */}
      <Card className="space-y-3">
        <h2 className="font-semibold">Backup & data</h2>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={exportJSON}><Download size={16} /> Export JSON</Button>
          <Button variant="secondary" onClick={exportCSV}><FileText size={16} /> Export CSV</Button>
        </div>
        <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Import JSON backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
        />
        {storage && (
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Database size={13} /> Using {formatBytes(storage.usage)}{storage.quota ? ` of ${formatBytes(storage.quota)}` : ''} on this device.
          </p>
        )}
        {dataAgeDays > 90 && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Your data is over 3 months old. Export a backup now so you don't lose it if this device is wiped.
          </p>
        )}
      </Card>

      {/* Danger */}
      <Card>
        <h2 className="mb-2 font-semibold text-red-600 dark:text-red-400">Reset</h2>
        <p className="mb-3 text-sm text-slate-500">Permanently delete all data and start over. Export a backup first.</p>
        <Button
          variant="danger"
          className="w-full"
          onClick={async () => {
            if (confirm('Delete ALL data and reset? This cannot be undone.')) {
              await store.resetAll();
            }
          }}
        >
          <Trash2 size={16} /> Reset everything
        </Button>
      </Card>

      {status && <p className="text-center text-sm text-emerald-600 dark:text-emerald-400">{status}</p>}
      <p className="pb-4 text-center text-xs text-slate-400">Runway 21 · offline-first · no accounts, no tracking.</p>
    </div>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 font-medium">
        <span className="text-slate-400">{icon}</span>
        {label}
      </span>
      {children}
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
