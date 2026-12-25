import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="pwa-update-toast" role="status" aria-live="polite">
      <span>New version ready</span>
      <button
        type="button"
        id="btn-pwa-refresh"
        className="pwa-refresh-btn"
        onClick={() => void updateServiceWorker(true)}
      >
        <RefreshCw size={13} /> Refresh
      </button>
      <button
        type="button"
        className="pwa-dismiss-btn"
        aria-label="Dismiss update notification"
        onClick={() => setNeedRefresh(false)}
      >
        ×
      </button>
    </div>
  );
}
