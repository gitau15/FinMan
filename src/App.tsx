import { useEffect, lazy, Suspense } from 'react';
import { Home, PlusCircle, Target, Coffee, Settings as SettingsIcon } from 'lucide-react';
import { useStore } from './store/useStore';
import { useNav, type Screen } from './store/nav';
import { runLocalReminderCheck } from './pwa/notifications';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { Onboarding } from './screens/Onboarding';

// Screens are code-split so the initial shell stays lean (Recharts, etc. load on demand).
const Dashboard = lazy(() => import('./screens/Dashboard').then((m) => ({ default: m.Dashboard })));
const WeeklyCheckin = lazy(() => import('./screens/WeeklyCheckin').then((m) => ({ default: m.WeeklyCheckin })));
const Goals = lazy(() => import('./screens/Goals').then((m) => ({ default: m.Goals })));
const Checkpoints = lazy(() => import('./screens/Checkpoints').then((m) => ({ default: m.Checkpoints })));
const CarGate = lazy(() => import('./screens/CarGate').then((m) => ({ default: m.CarGate })));
const Business = lazy(() => import('./screens/Business').then((m) => ({ default: m.Business })));
const Simulator = lazy(() => import('./screens/Simulator').then((m) => ({ default: m.Simulator })));
const Settings = lazy(() => import('./screens/Settings').then((m) => ({ default: m.Settings })));

const NAV: { screen: Screen; label: string; icon: typeof Home }[] = [
  { screen: 'dashboard', label: 'Home', icon: Home },
  { screen: 'goals', label: 'Goals', icon: Target },
  { screen: 'checkin', label: 'Check-in', icon: PlusCircle },
  { screen: 'business', label: 'Business', icon: Coffee },
  { screen: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const loaded = useStore((s) => s.loaded);
  const onboarded = useStore((s) => s.onboarded);
  const darkMode = useStore((s) => s.darkMode);
  const notificationsEnabled = useStore((s) => s.notificationsEnabled);
  const reminderDay = useStore((s) => s.reminderDay);
  const config = useStore((s) => s.config);
  const init = useStore((s) => s.init);
  const screen = useNav((s) => s.screen);
  const go = useNav((s) => s.go);

  useEffect(() => {
    init();
  }, [init]);

  // Apply dark mode to <html> so Tailwind's `dark:` variants activate.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', darkMode ? '#020617' : '#10b981');
  }, [darkMode]);

  // Fire any due local reminders when the app opens / regains focus.
  useEffect(() => {
    if (!onboarded) return;
    runLocalReminderCheck(config, { enabled: notificationsEnabled, reminderDay });
  }, [onboarded, notificationsEnabled, reminderDay, config]);

  if (!loaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-slate-400">Loading…</div>
    );
  }

  if (!onboarded) {
    return (
      <>
        <UpdatePrompt />
        <Onboarding />
      </>
    );
  }

  return (
    <div className="min-h-dvh">
      <UpdatePrompt />
      <main>
        <Suspense fallback={<div className="flex min-h-dvh items-center justify-center text-slate-400">Loading…</div>}>
          {screen === 'dashboard' && <Dashboard />}
          {screen === 'checkin' && <WeeklyCheckin />}
          {screen === 'goals' && <Goals />}
          {screen === 'checkpoints' && <Checkpoints />}
          {screen === 'cargate' && <CarGate />}
          {screen === 'business' && <Business />}
          {screen === 'simulator' && <Simulator />}
          {screen === 'settings' && <Settings />}
        </Suspense>
      </main>

      {/* Bottom navigation — thumb-reachable, big tap targets. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto flex max-w-md">
          {NAV.map(({ screen: s, label, icon: Icon }) => {
            const active = screen === s;
            const primary = s === 'checkin';
            return (
              <button
                key={s}
                onClick={() => go(s)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${
                  active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                }`}
              >
                <Icon size={primary ? 30 : 22} className={primary && !active ? 'text-emerald-600' : ''} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
