import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CapsuleLogoMark } from '../../components/BrandLogo';
import { Icon } from '../../components/Icons';
import { ModalDialog } from '../../components/ModalDialog';
import { Link, useRouter } from '../../components/router';
import { AuthShowcase } from './AuthShowcase';
import { useAuth } from './AuthContext';

interface RegisterErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  idNumber?: string;
  password?: string;
  acceptedPrivacy?: string;
}

export function RegisterPage() {
  const { registerPreview } = useAuth();
  const { goBack } = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const privacyRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: RegisterErrors = {};

    if (!fullName.trim()) nextErrors.fullName = 'Enter your full name.';
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    if (!phone.trim()) nextErrors.phone = 'Enter your phone number.';
    if (!idNumber.trim()) nextErrors.idNumber = 'Enter your ID number.';
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (!acceptedPrivacy) nextErrors.acceptedPrivacy = 'Confirm the privacy notice to continue.';

    setErrors(nextErrors);

    if (nextErrors.fullName) return fullNameRef.current?.focus();
    if (nextErrors.email) return emailRef.current?.focus();
    if (nextErrors.phone) return phoneRef.current?.focus();
    if (nextErrors.idNumber) return idRef.current?.focus();
    if (nextErrors.password) return passwordRef.current?.focus();
    if (nextErrors.acceptedPrivacy) return privacyRef.current?.focus();

    registerPreview({ fullName, phone: email || phone, idNumber });
  }

  return (
    <div className="auth2-shell">
      <a href="#main-content" className="skip-link">
        Skip to registration form
      </a>

      <div className="auth2-card">
        <AuthShowcase />

        <main id="main-content" className="auth2-form-side" aria-labelledby="signup-heading">
          <div className="auth2-form-box auth2-form-box--wide">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <CapsuleLogoMark variant="dark" />
              <button type="button" className="mc2-back-btn" onClick={() => goBack('/')}>
                <ArrowLeft size={15} strokeWidth={2} />
                <span>Back</span>
              </button>
            </div>

            <h1 id="signup-heading" className="auth2-title">
              Sign Up
            </h1>
            <p className="auth2-subtitle">Create your patient account to book and track care.</p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth2-grid-2">
                <div className="auth2-field">
                  <label htmlFor="reg-fullname">Full Name</label>
                  <input
                    ref={fullNameRef}
                    id="reg-fullname"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter full name"
                    value={fullName}
                    aria-invalid={Boolean(errors.fullName)}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                  />
                  {errors.fullName && <p className="auth2-error">{errors.fullName}</p>}
                </div>

                <div className="auth2-field">
                  <label htmlFor="reg-email">Email</label>
                  <input
                    ref={emailRef}
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    aria-invalid={Boolean(errors.email)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                  />
                  {errors.email && <p className="auth2-error">{errors.email}</p>}
                </div>
              </div>

              <div className="auth2-grid-2">
                <div className="auth2-field">
                  <label htmlFor="reg-phone">Phone Number</label>
                  <input
                    ref={phoneRef}
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="7123 4567"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                    }}
                  />
                  {errors.phone && <p className="auth2-error">{errors.phone}</p>}
                </div>

                <div className="auth2-field">
                  <label htmlFor="reg-id">ID Number</label>
                  <input
                    ref={idRef}
                    id="reg-id"
                    type="text"
                    placeholder="National / clinic ID"
                    value={idNumber}
                    aria-invalid={Boolean(errors.idNumber)}
                    onChange={(e) => {
                      setIdNumber(e.target.value);
                      if (errors.idNumber) setErrors((p) => ({ ...p, idNumber: undefined }));
                    }}
                  />
                  {errors.idNumber && <p className="auth2-error">{errors.idNumber}</p>}
                </div>
              </div>

              <div className="auth2-field">
                <label htmlFor="reg-password">Password</label>
                <div className="auth2-password-box">
                  <input
                    ref={passwordRef}
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                    }}
                  />
                  <button
                    type="button"
                    className="auth2-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((p) => !p)}
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
                  </button>
                </div>
                {errors.password && <p className="auth2-error">{errors.password}</p>}
              </div>

              <div className="auth2-check-wrap">
                <div className="auth2-check-row">
                  <input
                    ref={privacyRef}
                    id="reg-privacy"
                    type="checkbox"
                    checked={acceptedPrivacy}
                    aria-label="I agree to the privacy notice"
                    onChange={(e) => {
                      setAcceptedPrivacy(e.target.checked);
                      if (errors.acceptedPrivacy) {
                        setErrors((p) => ({ ...p, acceptedPrivacy: undefined }));
                      }
                    }}
                  />
                  <label htmlFor="reg-privacy">I have read the</label>
                  <button
                    type="button"
                    className="auth2-link-btn"
                    onClick={() => setPrivacyOpen(true)}
                  >
                    Privacy Notice
                  </button>
                </div>
                {errors.acceptedPrivacy && (
                  <p className="auth2-error">{errors.acceptedPrivacy}</p>
                )}
              </div>

              <button type="submit" className="auth2-btn-primary">
                Create Account
              </button>
            </form>

            <p className="auth2-bottom-switch">
              Already have an account?{' '}
              <Link to="/login" className="auth2-switch-strong">
                Log In
              </Link>
            </p>
          </div>
        </main>
      </div>

      <ModalDialog
        open={privacyOpen}
        eyebrow="HEALTHCARE PRIVACY"
        title="Your Records, Your Control"
        onClose={() => setPrivacyOpen(false)}
      >
        <p>
          MediClinicTrack separates operational scheduling from confidential clinical history.
          Receptionists, managers and administrators only access booking and account metadata.
        </p>
        <p>
          Medical notes, diagnoses and test results remain strictly restricted to authorised
          clinicians caring for you.
        </p>
      </ModalDialog>
    </div>
  );
}
