import { useRef, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icons';
import { ModalDialog } from '../../components/ModalDialog';
import { Link } from '../../components/router';
import { AuthShowcase } from './AuthShowcase';
import { useAuth } from './AuthContext';
import { DEMO_USERS, type UserRole } from './authTypes';

type Audience = 'patient' | 'staff';
type StaffRole = Exclude<UserRole, 'patient'>;

interface FieldErrors {
  identifier?: string;
  password?: string;
}

const STAFF_OPTIONS: Array<{ value: StaffRole; label: string }> = [
  { value: 'reception', label: 'Reception' },
  { value: 'clinician', label: 'Clinician' },
  { value: 'manager', label: 'Manager' },
  { value: 'admin', label: 'Administrator' },
];

export function LoginPage() {
  const { signInPreview } = useAuth();
  const [audience, setAudience] = useState<Audience>('patient');
  const [staffRole, setStaffRole] = useState<StaffRole>('reception');
  const [identifier, setIdentifier] = useState<string>(DEMO_USERS.patient.identifier);
  const [password, setPassword] = useState<string>('SamplePass1');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [helpOpen, setHelpOpen] = useState(false);

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const identifierLabel = audience === 'patient' ? 'Phone number or ID number' : 'Staff login ID';
  const identifierPlaceholder =
    audience === 'patient' ? 'Enter your phone or ID number' : 'Enter your staff login ID';

  function handleAudienceChange(nextAudience: Audience) {
    if (nextAudience === audience) return;
    setAudience(nextAudience);
    setErrors({});
    setShowPassword(false);
    setCapsLockOn(false);
    setIdentifier(
      nextAudience === 'patient'
        ? DEMO_USERS.patient.identifier
        : DEMO_USERS[staffRole].identifier,
    );
    setPassword('SamplePass1');
  }

  function handleStaffRoleChange(nextRole: StaffRole) {
    setStaffRole(nextRole);
    setIdentifier(DEMO_USERS[nextRole].identifier);
    setErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!identifier.trim()) {
      nextErrors.identifier =
        audience === 'patient'
          ? 'Enter your phone number or ID number.'
          : 'Enter your staff login ID.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    setErrors(nextErrors);

    if (nextErrors.identifier) {
      identifierRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    const targetRole: UserRole = audience === 'patient' ? 'patient' : staffRole;
    signInPreview({ role: targetRole, identifier });
  }

  return (
    <div className="auth-page">
      <a href="#main-content" className="skip-link">
        Skip to sign in form
      </a>

      <div className="auth-split">
        <AuthShowcase />

        <main id="main-content" className="auth-panel" aria-labelledby="login-heading">
          <div className="auth-panel__top-nav">
            <span>New to MediClinicTrack?</span>
            <Link to="/register" className="auth-switch-link">
              <span>Create an account</span>
              <Icon name="arrowUpRight" size={14} />
            </Link>
          </div>

          <div className="auth-form-card">
            <span className="auth-eyebrow">WELCOME TO MEDICLINICTRACK</span>
            <h1 id="login-heading" className="auth-heading">
              Good to see you again.
            </h1>
            <p className="auth-subtitle">Sign in to manage your appointments and follow-ups.</p>

            <div className="auth-role-tabs" role="group" aria-label="Account type">
              <button
                type="button"
                className={`auth-role-tabs__btn ${audience === 'patient' ? 'is-active' : ''}`}
                aria-pressed={audience === 'patient'}
                onClick={() => handleAudienceChange('patient')}
              >
                Patient
              </button>
              <button
                type="button"
                className={`auth-role-tabs__btn ${audience === 'staff' ? 'is-active' : ''}`}
                aria-pressed={audience === 'staff'}
                onClick={() => handleAudienceChange('staff')}
              >
                Clinic staff
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="login-identifier">{identifierLabel}</label>
                <input
                  ref={identifierRef}
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={identifierPlaceholder}
                  value={identifier}
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errors.identifier) {
                      setErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                />
                {errors.identifier && (
                  <p id="login-identifier-error" className="auth-field__error" role="alert">
                    {errors.identifier}
                  </p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password
                        ? 'login-password-error'
                        : capsLockOn
                          ? 'login-capslock-hint'
                          : undefined
                    }
                    onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                    onKeyDown={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                    onBlur={() => setCapsLockOn(false)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password && (
                  <p id="login-password-error" className="auth-field__error" role="alert">
                    {errors.password}
                  </p>
                )}
                {capsLockOn && !errors.password && (
                  <p id="login-capslock-hint" className="auth-field__hint" role="status">
                    Caps Lock is on.
                  </p>
                )}
              </div>

              {audience === 'staff' && (
                <div className="auth-field">
                  <label htmlFor="staff-workspace-preview">Preview staff workspace</label>
                  <select
                    id="staff-workspace-preview"
                    value={staffRole}
                    onChange={(e) => handleStaffRoleChange(e.target.value as StaffRole)}
                  >
                    {STAFF_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="auth-field__hint">
                    Frontend preview selector — in production, your verified staff account sets your
                    workspace automatically.
                  </p>
                </div>
              )}

              <p className="auth-reassurance">Your information stays within your care team.</p>

              <button type="submit" className="auth-primary-btn">
                <span>Sign in</span>
                <Icon name="arrowRight" size={18} />
              </button>
            </form>

            <p className="auth-help-row">
              Need help signing in?{' '}
              <button
                type="button"
                className="auth-inline-btn"
                onClick={() => setHelpOpen(true)}
              >
                Contact your clinic
              </button>
            </p>
          </div>

          <footer className="auth-panel__footer">
            MediClinicTrack · Community care, connected.
          </footer>
        </main>
      </div>

      <ModalDialog
        open={helpOpen}
        eyebrow="ACCOUNT SUPPORT"
        title="Need help signing in?"
        onClose={() => setHelpOpen(false)}
      >
        <p>
          Patients can speak with the reception desk at Central Community Clinic to confirm their
          registered phone number or identity number.
        </p>
        <p>
          Clinic staff members who need a password reset or role update should contact their System
          Administrator.
        </p>
        <div className="auth-modal-note">
          <strong>Account protection:</strong> Once connected to the backend service, five failed
          sign-in attempts temporarily lock an account for 15 minutes.
        </div>
      </ModalDialog>
    </div>
  );
}
