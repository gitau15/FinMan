import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw } from 'lucide-react';

/**
 * In-app "update available" prompt (§8). vite-plugin-pwa precaches the app
 * shell (cache-first) and checks for a new service worker on load; when one is
 * waiting we surface a non-intrusive banner so the user can refresh on demand.
 */
export function UpdatePrompt() {
  const [dismissed, setDismissed] = useState(false);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      // Re-check for updates every hour while the app stays open.
      if (registration) setInterval(() => registration.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh || dismissed) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 p-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}>
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-slate-900 p-3 text-white shadow-lg dark:bg-slate-800">
        <RefreshCw size={18} className="shrink-0" />
        <span className="flex-1 text-sm">A new version is ready.</span>
        <button onClick={() => updateServiceWorker(true)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold">
          Update
        </button>
        <button onClick={() => setDismissed(true)} className="rounded-lg px-2 py-1.5 text-sm text-slate-300">
          Later
        </button>
      </div>
    </div>
  );
}
