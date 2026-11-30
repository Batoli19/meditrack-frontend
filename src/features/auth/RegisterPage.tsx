import { useRef, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icons';
import { ModalDialog } from '../../components/ModalDialog';
import { Link } from '../../components/router';
import { AuthShowcase } from './AuthShowcase';
import { useAuth } from './AuthContext';

interface RegisterErrors {
  fullName?: string;
  dateOfBirth?: string;
  phone?: string;
  idNumber?: string;
  password?: string;
  acceptedPrivacy?: string;
}

export function RegisterPage() {
  const { registerPreview } = useAuth();
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const privacyRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: RegisterErrors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = 'Enter your full name.';
    }
    if (!dateOfBirth) {
      nextErrors.dateOfBirth = 'Select your date of birth.';
    }
    if (!phone.trim()) {
      nextErrors.phone = 'Enter your phone number.';
    }
    if (!idNumber.trim()) {
      nextErrors.idNumber = 'Enter your ID number.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (!acceptedPrivacy) {
      nextErrors.acceptedPrivacy = 'Confirm that you have read the privacy notice.';
    }

    setErrors(nextErrors);

    if (nextErrors.fullName) {
      fullNameRef.current?.focus();
      return;
    }
    if (nextErrors.dateOfBirth) {
      dobRef.current?.focus();
      return;
    }
    if (nextErrors.phone) {
      phoneRef.current?.focus();
      return;
    }
    if (nextErrors.idNumber) {
      idRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }
    if (nextErrors.acceptedPrivacy) {
      privacyRef.current?.focus();
      return;
    }

    registerPreview({ fullName, phone, idNumber });
  }

  return (
    <div className="auth-page">
      <a href="#main-content" className="skip-link">
        Skip to registration form
      </a>

      <div className="auth-split">
        <AuthShowcase />

        <main id="main-content" className="auth-panel" aria-labelledby="register-heading">
          <div className="auth-panel__top-nav">
            <span>Already registered?</span>
            <Link to="/login" className="auth-switch-link">
              <span>Sign in</span>
              <Icon name="arrowUpRight" size={14} />
            </Link>
          </div>

          <div className="auth-form-card auth-form-card--register">
            <span className="auth-eyebrow">WELCOME TO MEDICLINICTRACK</span>
            <h1 id="register-heading" className="auth-heading">
              Let’s get you started.
            </h1>
            <p className="auth-subtitle">Create your patient account to book your first visit.</p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth-field-grid">
                <div className="auth-field">
                  <label htmlFor="reg-fullname">Full name</label>
                  <input
                    ref={fullNameRef}
                    id="reg-fullname"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Full name"
                    value={fullName}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'reg-fullname-error' : undefined}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                  />
                  {errors.fullName && (
                    <p id="reg-fullname-error" className="auth-field__error" role="alert">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-dob">Date of birth</label>
                  <input
                    ref={dobRef}
                    id="reg-dob"
                    name="dateOfBirth"
                    type="date"
                    autoComplete="bday"
                    value={dateOfBirth}
                    aria-invalid={Boolean(errors.dateOfBirth)}
                    aria-describedby={errors.dateOfBirth ? 'reg-dob-error' : undefined}
                    onChange={(e) => {
                      setDateOfBirth(e.target.value);
                      if (errors.dateOfBirth) {
                        setErrors((prev) => ({ ...prev, dateOfBirth: undefined }));
                      }
                    }}
                  />
                  {errors.dateOfBirth && (
                    <p id="reg-dob-error" className="auth-field__error" role="alert">
                      {errors.dateOfBirth}
                    </p>
                  )}
                </div>
              </div>

              <div className="auth-field-grid">
                <div className="auth-field">
                  <label htmlFor="reg-phone">Phone number</label>
                  <input
                    ref={phoneRef}
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Phone number"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'reg-phone-error' : undefined}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                  />
                  {errors.phone && (
                    <p id="reg-phone-error" className="auth-field__error" role="alert">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-idnumber">ID number</label>
                  <input
                    ref={idRef}
                    id="reg-idnumber"
                    name="idNumber"
                    type="text"
                    placeholder="ID number"
                    value={idNumber}
                    aria-invalid={Boolean(errors.idNumber)}
                    aria-describedby={errors.idNumber ? 'reg-idnumber-error' : undefined}
                    onChange={(e) => {
                      setIdNumber(e.target.value);
                      if (errors.idNumber) setErrors((prev) => ({ ...prev, idNumber: undefined }));
                    }}
                  />
                  {errors.idNumber && (
                    <p id="reg-idnumber-error" className="auth-field__error" role="alert">
                      {errors.idNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="reg-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    ref={passwordRef}
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Password"
                    value={password}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'reg-password-error' : 'reg-password-hint'}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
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
                {errors.password ? (
                  <p id="reg-password-error" className="auth-field__error" role="alert">
                    {errors.password}
                  </p>
                ) : (
                  <p id="reg-password-hint" className="auth-field__hint">
                    Use at least 8 characters.
                  </p>
                )}
              </div>

              <div className="auth-checkbox-wrap">
                <div className="auth-checkbox">
                  <input
                    ref={privacyRef}
                    id="reg-privacy"
                    type="checkbox"
                    checked={acceptedPrivacy}
                    aria-label="I have read the privacy notice"
                    aria-invalid={Boolean(errors.acceptedPrivacy)}
                    aria-describedby={errors.acceptedPrivacy ? 'reg-privacy-error' : undefined}
                    onChange={(e) => {
                      setAcceptedPrivacy(e.target.checked);
                      if (errors.acceptedPrivacy) {
                        setErrors((prev) => ({ ...prev, acceptedPrivacy: undefined }));
                      }
                    }}
                  />
                  <label htmlFor="reg-privacy">I have read the</label>
                  <button
                    type="button"
                    className="auth-inline-btn"
                    onClick={() => setPrivacyOpen(true)}
                  >
                    privacy notice
                  </button>
                  <span aria-hidden="true">.</span>
                </div>
                {errors.acceptedPrivacy && (
                  <p id="reg-privacy-error" className="auth-field__error" role="alert">
                    {errors.acceptedPrivacy}
                  </p>
                )}
              </div>

              <button type="submit" className="auth-primary-btn">
                <span>Create my account</span>
                <Icon name="arrowRight" size={18} />
              </button>
            </form>
          </div>

          <footer className="auth-panel__footer">
            MediClinicTrack · Community care, connected.
          </footer>
        </main>
      </div>

      <ModalDialog
        open={privacyOpen}
        eyebrow="DATA PROTECTION & PRIVACY"
        title="How MediClinicTrack protects your information"
        onClose={() => setPrivacyOpen(false)}
      >
        <p>
          Your contact details and appointment bookings are used only to coordinate visits and
          reminders at your community clinic.
        </p>
        <p>
          Receptionists, clinic managers and administrators see operational booking details only.
          Medical histories, consultation notes and diagnoses are strictly restricted to authorised
          clinicians caring for you.
        </p>
        <div className="auth-modal-note">
          <strong>Frontend preview note:</strong> Submitting this screen navigates into the Patient
          workspace locally in browser memory; no personal data is transmitted or stored yet.
        </div>
      </ModalDialog>
    </div>
  );
}
