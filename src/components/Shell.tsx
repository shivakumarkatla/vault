import { NavLink } from 'react-router-dom';
import { useResource } from '../data/repo';
import { useSyncStatus } from '../sync/status';
import { useElapsed, useTimer } from '../ui/timer';
import { useUI } from '../ui/UIContext';

function syncText(s: ReturnType<typeof useSyncStatus>): string {
  switch (s.state) {
    case 'off':
      return 'Saved on this device';
    case 'signed-out':
      return 'Saved on this device · sign in to sync';
    case 'syncing':
      return 'Syncing…';
    case 'error':
      return s.error ?? 'Sync paused';
    default:
      return 'Synced';
  }
}

export function Header() {
  const status = useSyncStatus();
  const timer = useTimer();
  const running = useResource(timer?.id);
  const clock = useElapsed(timer?.start);
  const { openDetail } = useUI();
  return (
    <header className="app-header">
      <span className="brand">Vault</span>
      <span className="sync-note">{syncText(status)}</span>
      {timer && running && (
        <button className="timer-chip" onClick={() => openDetail(timer.id)} aria-label={`Timer running for ${running.title}`}>
          {clock}
        </button>
      )}
    </header>
  );
}

const icons = {
  home: <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  library: <path d="M4 5h4v15H4zM10 5h4v15h-4zM16.5 5.5l3.8-1 3.2 14.6-3.8.9z" />,
  insights: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  more: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
};

function Tab({ to, label, icon }: { to: string; label: string; icon: keyof typeof icons }) {
  return (
    <NavLink to={to} end className={({ isActive }) => (isActive ? 'active' : undefined)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {icons[icon]}
      </svg>
      {label}
    </NavLink>
  );
}

export function TabBar() {
  const { openForm } = useUI();
  return (
    <nav className="tabbar" aria-label="Sections">
      <Tab to="/" label="Home" icon="home" />
      <Tab to="/library" label="Library" icon="library" />
      <button className="fab" onClick={() => openForm()} aria-label="Add a resource">
        +
      </button>
      <Tab to="/insights" label="Insights" icon="insights" />
      <Tab to="/more" label="More" icon="more" />
    </nav>
  );
}
