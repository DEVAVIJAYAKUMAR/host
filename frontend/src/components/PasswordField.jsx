import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  autoComplete,
  error,
  required = true,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field-group">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className={`input-wrapper ${error ? 'input-wrapper--error' : ''}`}>
        <Lock className="input-icon" size={17} aria-hidden="true" />
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="visibility-toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
