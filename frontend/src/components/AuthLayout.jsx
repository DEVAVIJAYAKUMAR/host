import { Link } from 'react-router-dom';
import { Database, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthLayout({ mode, title, subtitle, children }) {
  const { dbStatus } = useAuth();

  const statusLabel =
    dbStatus.state === 'online'
      ? `API Online • ${dbStatus.database === 'postgresql' ? 'PostgreSQL' : dbStatus.database || 'DB'}`
      : dbStatus.state === 'offline'
        ? 'Backend Offline'
        : 'Checking API...';

  return (
    <div className="auth-shell">
      <aside className="auth-brand-panel">
        <div className="brand-badge">
          <ShieldCheck size={18} />
          <span>Full-Stack Auth Portal</span>
        </div>

        <div className="brand-copy">
          <h1>Secure access for modern web apps.</h1>
          <p>
            Powered by React, Django REST Framework, JWT rotation, and PostgreSQL / cloud-ready
            database persistence.
          </p>
        </div>

        <div className="feature-list">
          <div className="feature-item">
            <span className="feature-dot" />
            <div>
              <strong>JWT Authentication</strong>
              <p>Access &amp; refresh tokens with server-side token blacklisting on sign out.</p>
            </div>
          </div>
          <div className="feature-item">
            <span className="feature-dot" />
            <div>
              <strong>PostgreSQL &amp; Cloud DB Ready</strong>
              <p>Connect Supabase, Neon, Render, or local Postgres via a single DATABASE_URL.</p>
            </div>
          </div>
        </div>

        <div className={`status-pill status-pill--${dbStatus.state}`}>
          <Database size={15} />
          <span>{statusLabel}</span>
        </div>
      </aside>

      <main className="auth-card-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <Link
              to="/login"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`}
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab ${mode === 'signup' ? 'auth-tab--active' : ''}`}
            >
              Create Account
            </Link>
          </div>

          <header className="auth-header">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
