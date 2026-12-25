import { LogOut, Settings, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar({ onOpenSettings }) {
  const { user, logout } = useAuth();
  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <ShieldCheck size={19} />
          </div>
          <span>SubGuard</span>
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenSettings}
            title="Update monthly budget and currency"
          >
            <Settings size={15} />
            <span>Budget</span>
          </button>

          <div className="user-chip" title={user?.email}>
            <span className="avatar-dot">{initial}</span>
            <span className="user-chip-name">{user?.name}</span>
          </div>

          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
