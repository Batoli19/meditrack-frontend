import { CapsuleLogoMark } from '../../components/BrandLogo';

export function AuthShowcase() {
  return (
    <section className="auth2-hero" aria-label="MediClinicTrack healthcare overview">
      <img
        src="/assets/login-doctor.jpg"
        alt="Clinician in a white coat holding a stethoscope"
        className="auth2-hero__img"
      />
      <div className="auth2-hero__gradient" aria-hidden="true" />

      <div className="auth2-hero__caption">
        <div className="auth2-hero__brand">
          <CapsuleLogoMark variant="light" />
          <span className="auth2-hero__wordmark">MEDICLINICTRACK</span>
        </div>
        <p className="auth2-hero__tagline">
          Empowering Healthcare, One Click at a Time:
          <br />
          Your Health, Your Records, Your Control.
        </p>
      </div>
    </section>
  );
}
