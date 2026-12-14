import { CapsuleLogoMark } from '../../components/BrandLogo';

export function AuthShowcase() {
  return (
    <section className="auth2-hero" aria-label="MediClinicTrack healthcare overview">
      <img
        src="/assets/login-doctor.jpg"
        alt="Health care specialist in a white coat holding a stethoscope"
        className="auth2-hero__img"
      />
      <div className="auth2-hero__gradient" aria-hidden="true" />

      <div className="auth2-hero__caption">
        <div className="auth2-hero__brand">
          <CapsuleLogoMark variant="light" />
        </div>
      </div>
    </section>
  );
}
