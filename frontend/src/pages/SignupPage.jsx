import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, User } from 'lucide-react';
import { ApiError } from '../api/auth';
import { AuthLayout } from '../components/AuthLayout';
import { PasswordField } from '../components/PasswordField';
import { useAuth } from '../context/AuthContext';

export function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = useMemo(
    () => [
      { label: 'At least 8 characters', met: form.password.length >= 8 },
      { label: 'Contains letters & numbers or symbols', met: /[^\d]/.test(form.password) && form.password.length > 0 },
      {
        label: 'Passwords match',
        met: Boolean(form.password) && form.password === form.confirm_password,
      },
    ],
    [form.password, form.confirm_password],
  );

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
    if (form.full_name.trim().length < 2) {
      nextErrors.full_name = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (form.password !== form.confirm_password) {
      nextErrors.confirm_password = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirm_password: form.confirm_password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors || {});
        setFormError(error.message);
      } else {
        setFormError('Unable to create account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      mode="signup"
      title="Create your account"
      subtitle="Get started in seconds with a secure PostgreSQL-backed account."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="alert-banner" role="alert">
            <AlertCircle size={18} />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="field-group">
          <label className="field-label" htmlFor="signup-name">
            Full name
          </label>
          <div className={`input-wrapper ${fieldErrors.full_name ? 'input-wrapper--error' : ''}`}>
            <User className="input-icon" size={17} aria-hidden="true" />
            <input
              id="signup-name"
              name="full_name"
              type="text"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Ada Lovelace"
              autoComplete="name"
              required
              aria-invalid={Boolean(fieldErrors.full_name)}
              aria-describedby={fieldErrors.full_name ? 'signup-name-error' : undefined}
            />
          </div>
          {fieldErrors.full_name ? (
            <p id="signup-name-error" className="field-error" role="alert">
              {fieldErrors.full_name}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="signup-email">
            Email address
          </label>
          <div className={`input-wrapper ${fieldErrors.email ? 'input-wrapper--error' : ''}`}>
            <Mail className="input-icon" size={17} aria-hidden="true" />
            <input
              id="signup-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="ada@example.com"
              autoComplete="email"
              required
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
            />
          </div>
          {fieldErrors.email ? (
            <p id="signup-email-error" className="field-error" role="alert">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="signup-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          placeholder="Create a strong password"
          autoComplete="new-password"
          error={fieldErrors.password}
        />

        <PasswordField
          id="signup-confirm-password"
          name="confirm_password"
          label="Confirm password"
          value={form.confirm_password}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={fieldErrors.confirm_password}
        />

        <ul className="password-checklist" aria-label="Password requirements">
          {passwordChecks.map((rule) => (
            <li key={rule.label} className={rule.met ? 'rule-met' : ''}>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>

        <button className="submit-btn" type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="spin" size={18} />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight size={18} />
            </>
          )}
        </button>

        <p className="auth-footer-note">
          Already registered? <Link to="/login">Sign in instead</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
