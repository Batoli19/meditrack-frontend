import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CapsuleLogoMark } from '../../components/BrandLogo';
import { Icon } from '../../components/Icons';
import { ModalDialog } from '../../components/ModalDialog';
import { CookieSettingsButton } from '../../components/CookiePreferences';
import { Link, useRouter } from '../../components/router';
import { AuthShowcase } from './AuthShowcase';
import { useAuth } from './AuthContext';
import { api, explain } from '../clinic/clinicApi';
import { GoogleSignIn, type GooglePatient } from './GoogleSignIn';
import { RegisterPage } from './RegisterPage';
const fragment = new URLSearchParams(location.hash.slice(1));
let recovery = fragment.get('type') === 'recovery' ? fragment.get('access_token') : null;
if (fragment.has('access_token')) history.replaceState(null, '', location.pathname);

interface FieldErrors {
  identifier?: string;
  password?: string;
}

export function LoginPage() {
  const { signIn } = useAuth();
  const [googlePatient, setGooglePatient] = useState<GooglePatient>();
  const { goBack } = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [forgotOpen, setForgotOpen] = useState(Boolean(recovery));
  const [replacement, setReplacement] = useState('');

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const remember = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!identifier.trim()) {
      nextErrors.identifier = 'Enter your email address.';
    }
    if (identifier.trim() && !identifierRef.current?.validity.valid) {
      nextErrors.identifier = 'Enter a valid email address.';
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

    setBusy(true);
    setMessage('');
    try {
      await signIn(identifier.trim(), password, remember.current?.checked === true);
    } catch (err) {
      setMessage(explain(err));
    } finally {
      setBusy(false);
    }
  }

  if (googlePatient) return <RegisterPage googlePatient={googlePatient}
    cancelGoogle={() => setGooglePatient(undefined)} />;

  return (
    <div className="auth2-shell auth-glass">
      <a href="#main-content" className="skip-link">
        Skip to login form
      </a>

      <div className="auth2-card">
        <AuthShowcase />

        <main
          id="main-content"
          className="auth2-form-side"
          aria-labelledby="login-heading"
        >
          <div className="auth2-form-box">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <CapsuleLogoMark variant="dark" />
              <button type="button" className="mc2-back-btn" onClick={() => goBack('/')}>
                <ArrowLeft size={15} strokeWidth={2} />
                <span>Back</span>
              </button>
            </div>

            <h1 id="login-heading" className="auth2-title">
              Login
            </h1>
            <label className="remember-session">
              <input type="checkbox" autoComplete="off" ref={remember} disabled={busy} />
              Keep me signed in for 7 days
            </label>
            {!forgotOpen && <GoogleSignIn remember={remember} onRegister={setGooglePatient} />}
            {message && (
              <p className="auth2-error" role="alert">
                {message}
              </p>
            )}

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
                    aria-describedby={
                      errors.password ? 'login-password-error' : undefined
                    }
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

              <button disabled={busy} type="submit" className="auth2-btn-primary">
                Log In
              </button>
            </form>

            <Link to="/demo" className="demo-access">Try demo</Link>
            <p className="auth2-bottom-switch">
              Don’t have an account?{' '}
              <Link to="/register" className="auth2-switch-strong">
                Sign Up
              </Link>
            </p>
            <CookieSettingsButton className="auth2-link-btn auth-cookie-link" />
          </div>
        </main>
      </div>

      <ModalDialog
        open={forgotOpen}
        title="Reset your password"
        onClose={() => {
          recovery = null;
          setForgotOpen(false);
        }}
      >
        <form
          className="auth2-field"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setMessage('');
            try {
              if (recovery) {
                await api(
                  '/auth/reset',
                  { accessToken: recovery, password: replacement },
                  false,
                );
                recovery = null;
                setReplacement('');
                setMessage('Password updated. Log in.');
              } else {
                await api('/auth/recover', { email: identifier }, false);
                setMessage('If registered, check your email.');
              }
              setForgotOpen(false);
            } catch (err) {
              setMessage(explain(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          {recovery ? (
            <label>
              New password
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
              />
            </label>
          ) : (
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
          )}
          {message && <p role="alert">{message}</p>}
          <button className="auth2-btn-primary" disabled={busy}>
            {recovery ? 'Save password' : 'Send reset link'}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
