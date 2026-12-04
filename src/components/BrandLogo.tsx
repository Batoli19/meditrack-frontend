interface CapsuleMarkProps {
  variant?: 'light' | 'dark';
}

/**
 * Capsule pill emblem matching the Login reference design (Image 2).
 */
export function CapsuleLogoMark({ variant = 'dark' }: CapsuleMarkProps) {
  const isLight = variant === 'light';
  const stroke = isLight ? '#ffffff' : '#111317';
  const leftFill = isLight ? '#ffffff' : '#111317';
  const dotFill = isLight ? '#ffffff' : '#111317';

  return (
    <svg
      width="44"
      height="20"
      viewBox="0 0 44 20"
      fill="none"
      aria-hidden="true"
      className="capsule-mark"
    >
      <rect x="1.25" y="1.25" width="41.5" height="17.5" rx="8.75" fill={isLight ? 'rgba(255,255,255,0.14)' : '#ffffff'} stroke={stroke} strokeWidth="2" />
      <path d="M10 2.25h12v15.5H10a7.75 7.75 0 0 1 0-15.5Z" fill={leftFill} />
      <line x1="22" y1="1.5" x2="22" y2="18.5" stroke={stroke} strokeWidth="1.8" />
      <circle cx="27.5" cy="7" r="1.25" fill={dotFill} />
      <circle cx="32" cy="7" r="1.25" fill={dotFill} />
      <circle cx="36.5" cy="7" r="1.25" fill={dotFill} />
      <circle cx="29.5" cy="10.2" r="1.25" fill={dotFill} />
      <circle cx="34.2" cy="10.2" r="1.25" fill={dotFill} />
      <circle cx="27.5" cy="13.4" r="1.25" fill={dotFill} />
      <circle cx="32" cy="13.4" r="1.25" fill={dotFill} />
      <circle cx="36.5" cy="13.4" r="1.25" fill={dotFill} />
    </svg>
  );
}

/**
 * Rounded-square 3-bar icon tile matching the top-left rail emblem of the Dashboard reference (Image 1).
 */
export function BentoRailMark() {
  return (
    <div className="bento-rail-mark" aria-label="MediClinicTrack">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="4.2" height="16" rx="2.1" fill="#2563eb" />
        <rect x="10.2" y="8.5" width="4.2" height="11.5" rx="2.1" fill="#60a5fa" />
        <rect x="16.4" y="13" width="4.2" height="7" rx="2.1" fill="#1d4ed8" />
        <circle cx="18.5" cy="7.5" r="2.1" fill="#93c5fd" />
      </svg>
    </div>
  );
}
