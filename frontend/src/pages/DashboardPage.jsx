import { useState } from 'react';
import { Calendar, Database, LogOut, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user, dbStatus, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  const joinedDate = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  return (
    <div className="dashboard-shell">
      <header className="dashboard-topbar">
        <div className="topbar-brand">
          <ShieldCheck size={20} />
          <span>Account Portal</span>
        </div>
        <button
          type="button"
          className="logout-btn"
          onClick={handleLogout}
          disabled={signingOut}
        >
          <LogOut size={16} />
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </header>

      <main className="dashboard-main">
        <section className="welcome-card">
          <div className="avatar-circle" aria-hidden="true">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <span className="eyebrow">Authenticated Session</span>
            <h1>Hello, {user?.full_name || 'User'}</h1>
            <p>Your session is verified with a JWT bearer token issued by the Django API.</p>
          </div>
        </section>

        <section className="info-grid" aria-label="Account details">
          <article className="info-card">
            <div className="info-card__label">
              <User size={16} />
              <span>Full Name</span>
            </div>
            <p className="info-card__value">{user?.full_name}</p>
          </article>

          <article className="info-card">
            <div className="info-card__label">
              <Mail size={16} />
              <span>Email Address</span>
            </div>
            <p className="info-card__value">{user?.email}</p>
          </article>

          <article className="info-card">
            <div className="info-card__label">
              <Calendar size={16} />
              <span>Member Since</span>
            </div>
            <p className="info-card__value">{joinedDate}</p>
          </article>

          <article className="info-card">
            <div className="info-card__label">
              <Database size={16} />
              <span>Database Backend</span>
            </div>
            <p className="info-card__value">
              {dbStatus.state === 'online'
                ? dbStatus.database === 'postgresql'
                  ? 'PostgreSQL (Connected)'
                  : `${dbStatus.database} (Local Dev)`
                : 'Unavailable'}
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
