import { BrandLogo } from '../../components/BrandLogo';
import { Icon } from '../../components/Icons';

export function AuthShowcase() {
  return (
    <section className="auth-showcase" aria-labelledby="auth-showcase-heading">
      <div className="auth-showcase__top">
        <BrandLogo />
      </div>

      <div className="auth-showcase__copy">
        <span className="auth-showcase__kicker">
          <Icon name="heart" size={14} />
          <span>Care starts with a connection</span>
        </span>
        <h2 id="auth-showcase-heading" className="auth-showcase__title">
          Your next step
          <br />
          to better care.
        </h2>
        <p className="auth-showcase__description">
          Book your visit, keep track of appointments and stay connected to your community clinic.
        </p>
      </div>

      <div className="auth-showcase__art" aria-hidden="true">
        <svg
          viewBox="0 0 420 260"
          className="auth-showcase__svg"
          role="presentation"
          focusable="false"
        >
          <circle cx="232" cy="143" r="111" fill="#dae4ff" />
          <rect x="83" y="27" width="265" height="204" rx="17" fill="#ffffff" />
          <path d="M83 44q0-17 17-17h231q17 0 17 17v32H83Z" fill="#4161d8" />
          <path
            d="M143 17v24m145-24v24"
            stroke="#173f9e"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <g fill="#c9d5f4">
            <rect x="109" y="94" width="29" height="9" rx="4" />
            <rect x="155" y="94" width="29" height="9" rx="4" />
            <rect x="201" y="94" width="29" height="9" rx="4" />
            <rect x="247" y="94" width="29" height="9" rx="4" />
            <rect x="293" y="94" width="29" height="9" rx="4" />
          </g>
          <g fill="#f0f4fc">
            <rect x="106" y="117" width="33" height="30" rx="6" />
            <rect x="152" y="117" width="33" height="30" rx="6" />
            <rect x="198" y="117" width="33" height="30" rx="6" />
            <rect x="244" y="117" width="33" height="30" rx="6" />
            <rect x="290" y="117" width="33" height="30" rx="6" />
            <rect x="106" y="159" width="33" height="30" rx="6" />
            <rect x="152" y="159" width="33" height="30" rx="6" />
            <rect x="244" y="159" width="33" height="30" rx="6" />
            <rect x="290" y="159" width="33" height="30" rx="6" />
          </g>
          <rect x="198" y="159" width="33" height="30" rx="6" fill="#45a79e" />
          <path
            d="m207 174 5 5 10-12"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="346" cy="204" r="35" fill="#0d817f" />
          <path
            d="M346 186v36m-18-18h36"
            stroke="#ffffff"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M70 207c-39-17-42-56-11-59 2 26 8 38 19 49-3-42 34-53 36-28-11 10-23 20-36 34Z"
            fill="#9bcfc5"
          />
        </svg>

        <div className="auth-showcase__float-card">
          <span className="auth-showcase__float-badge">
            <Icon name="check" size={16} />
          </span>
          <div>
            <strong>Your care, organised</strong>
            <small>Every appointment in one place.</small>
          </div>
        </div>
      </div>

      <p className="auth-showcase__footer">
        <Icon name="shield" size={15} />
        <span>Thoughtfully designed for community care.</span>
      </p>

      <div className="auth-showcase__blob" aria-hidden="true" />
    </section>
  );
}
