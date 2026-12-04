interface MediTrackLogoProps {
  variant?: 'light' | 'dark';
  showWordmark?: boolean;
  iconSize?: number;
  fontSize?: string;
}

/**
 * Medical Cross + Tilted Orbit Swoosh emblem matching the MediTRACK brand mark.
 */
export function MediTrackEmblem({
  size = 24,
  color = 'currentColor',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M12.5 9.5H17.5V14.5H22.5V19.5H17.5V24.5H12.5V19.5H7.5V14.5H12.5V9.5Z"
        fill={color}
      />
      <path
        d="M19.8 7.2C25.8 6.9 29.8 11.2 28.9 17.8C27.9 24.9 21.1 31.2 13.8 31.1C10.1 31.0 7.5 29.2 6.8 26.3C8.5 28.2 11.4 29.0 14.8 28.5C20.9 27.6 25.9 22.1 26.5 16.3C27.0 11.5 24.2 8.2 19.8 7.2Z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Primary MediTRACK lockup used across Landing, Login, Sign Up, and System Workspaces.
 */
export function MediTrackLogo({
  variant = 'dark',
  showWordmark = true,
  iconSize = 26,
  fontSize = '1.18rem',
}: MediTrackLogoProps) {
  const color = variant === 'light' ? '#ffffff' : '#111317';

  return (
    <span
      className="meditrack-brand-lockup"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        color,
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      <MediTrackEmblem size={iconSize} color={color} />
      {showWordmark && (
        <span
          style={{
            fontSize,
            fontWeight: 500,
            letterSpacing: '-0.02em',
            color,
            fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          Medi<em style={{ fontStyle: 'italic', fontWeight: 500, letterSpacing: '0.01em' }}>TRACK</em>
        </span>
      )}
    </span>
  );
}

/**
 * Backwards-compatible export used on Login & Sign Up forms.
 */
export function CapsuleLogoMark({ variant = 'dark' }: { variant?: 'light' | 'dark' }) {
  return <MediTrackLogo variant={variant} iconSize={28} fontSize="1.25rem" />;
}
