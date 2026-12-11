import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Mail } from 'lucide-react';
import { ApiError } from '../api/auth';
import { AuthLayout } from '../components/AuthLayout';
import { PasswordField } from '../components/PasswordField';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Please enter your email address.';
    if (!form.password) nextErrors.password = 'Please enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors || {});
        setFormError(error.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      mode="login"
      title="Welcome back"
      subtitle="Sign in with your email and password to access your account."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="alert-banner" role="alert">
            <AlertCircle size={18} />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="field-group">
          <label className="field-label" htmlFor="login-email">
            Email address
          </label>
          <div className={`input-wrapper ${fieldErrors.email ? 'input-wrapper--error' : ''}`}>
            <Mail className="input-icon" size={17} aria-hidden="true" />
            <input
              id="login-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            />
          </div>
          {fieldErrors.email ? (
            <p id="login-email-error" className="field-error" role="alert">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={fieldErrors.password}
        />

        <button className="submit-btn" type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="spin" size={18} />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight size={18} />
            </>
          )}
        </button>

        <p className="auth-footer-note">
          Don&apos;t have an account? <Link to="/signup">Create one now</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
