import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CapsuleLogoMark } from '../../components/BrandLogo';
import { GoogleMark, Icon } from '../../components/Icons';
import { ModalDialog } from '../../components/ModalDialog';
import { Link, useRouter } from '../../components/router';
import { AuthShowcase } from './AuthShowcase';
import { useAuth } from './AuthContext';
import { DEMO_USERS, type UserRole } from './authTypes';

interface FieldErrors {
  identifier?: string;
  password?: string;
}

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; email: string }> = [
  { value: 'patient', label: 'Patient', email: 'naledi.mokoena@mediclinic.bw' },
  { value: 'reception', label: 'Reception', email: 'sarah.molefe@mediclinic.bw' },
  { value: 'clinician', label: 'Clinician', email: 'dr.dube@mediclinic.bw' },
  { value: 'manager', label: 'Manager', email: 'neo.phiri@mediclinic.bw' },
  { value: 'admin', label: 'Admin', email: 'admin@mediclinic.bw' },
];

export function LoginPage() {
  const { signInPreview } = useAuth();
  const { goBack } = useRouter();
  const [selectedRole, setSelectedRole] = useState<UserRole>('reception');
  const [identifier, setIdentifier] = useState<string>('sarah.molefe@mediclinic.bw');
  const [password, setPassword] = useState<string>('SamplePass1');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [forgotOpen, setForgotOpen] = useState(false);

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function handleRoleSelect(role: UserRole) {
    setSelectedRole(role);
    const preset = ROLE_OPTIONS.find((r) => r.value === role);
    if (preset) {
      setIdentifier(preset.email);
    }
    setErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!identifier.trim()) {
      nextErrors.identifier = 'Enter your email address.';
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

    signInPreview({ role: selectedRole, identifier });
  }

  function handleGoogleSignIn() {
    signInPreview({
      role: selectedRole,
      identifier: identifier.trim() || DEMO_USERS[selectedRole].identifier,
    });
  }

  return (
    <div className="auth2-shell">
      <a href="#main-content" className="skip-link">
        Skip to login form
      </a>

      <div className="auth2-card">
        <AuthShowcase />

        <main id="main-content" className="auth2-form-side" aria-labelledby="login-heading">
          <div className="auth2-form-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <CapsuleLogoMark variant="dark" />
              <button type="button" className="mc2-back-btn" onClick={() => goBack('/')}>
                <ArrowLeft size={15} strokeWidth={2} />
                <span>Back</span>
              </button>
            </div>

            <h1 id="login-heading" className="auth2-title">
              Login
            </h1>
            <p className="auth2-subtitle">Login to your account.</p>

            <div className="auth2-role-bar" role="group" aria-label="Preview workspace role">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`auth2-role-chip ${selectedRole === opt.value ? 'is-active' : ''}`}
                  aria-pressed={selectedRole === opt.value}
                  onClick={() => handleRoleSelect(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth2-field">
                <label htmlFor="login-email">Email</label>
                <input
                  ref={identifierRef}
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={identifier}
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={errors.identifier ? 'login-email-error' : undefined}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errors.identifier) {
                      setErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                />
                {errors.identifier && (
                  <p id="login-email-error" className="auth2-error" role="alert">
                    {errors.identifier}
                  </p>
                )}
              </div>

              <div className="auth2-field">
                <label htmlFor="login-password">Password</label>
                <div className="auth2-password-box">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="auth2-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
                  </button>
                </div>
                {errors.password && (
                  <p id="login-password-error" className="auth2-error" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="auth2-forgot-row">
                <button
                  type="button"
                  className="auth2-link-btn"
                  onClick={() => setForgotOpen(true)}
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" className="auth2-btn-primary">
                Log In
              </button>

              <button
                type="button"
                className="auth2-btn-google"
                onClick={handleGoogleSignIn}
              >
                <GoogleMark />
                <span>Log in with Google</span>
              </button>
            </form>

            <p className="auth2-bottom-switch">
              Don’t have an account?{' '}
              <Link to="/register" className="auth2-switch-strong">
                Sign Up
              </Link>
            </p>
          </div>
        </main>
      </div>

      <ModalDialog
        open={forgotOpen}
        eyebrow="PASSWORD RECOVERY"
        title="Reset your password"
        onClose={() => setForgotOpen(false)}
      >
        <p>
          Patients can verify their identity with clinic reception to reset account access. Clinic
          staff members should contact their System Administrator.
        </p>
        <div className="auth-modal-note">
          <strong>Account security rule:</strong> Five incorrect password attempts lock an account
          for 15 minutes once connected to the authentication service.
        </div>
      </ModalDialog>
    </div>
  );
}
