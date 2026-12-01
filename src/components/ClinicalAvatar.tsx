import { useState } from 'react';

export type PortraitSlot = 'q1' | 'q2' | 'q3' | 'q4' | 'hero';

interface ClinicalAvatarProps {
  initials: string;
  name?: string;
  portrait?: PortraitSlot;
  tone?: 'emerald' | 'blue' | 'indigo' | 'teal' | 'slate' | 'amber';
  size?: number;
  onlineDot?: boolean;
}

const TONE_MAP: Record<
  NonNullable<ClinicalAvatarProps['tone']>,
  { bg: string; border: string; fg: string }
> = {
  blue: { bg: '#e8f1ff', border: '#bfd7ff', fg: '#155eef' },
  indigo: { bg: '#eef2ff', border: '#c7d2fe', fg: '#4338ca' },
  teal: { bg: '#e6f7fb', border: '#bae6fd', fg: '#0284c7' },
  emerald: { bg: '#ecfdf5', border: '#a7f3d0', fg: '#047857' },
  slate: { bg: '#f1f5f9', border: '#cbd5e1', fg: '#334155' },
  amber: { bg: '#fff7ed', border: '#fed7aa', fg: '#c2410c' },
};

const QUADRANT_POS: Record<Exclude<PortraitSlot, 'hero'>, string> = {
  q1: '0% 0%',
  q2: '100% 0%',
  q3: '0% 100%',
  q4: '100% 100%',
};

export function ClinicalAvatar({
  initials,
  name,
  portrait,
  tone = 'blue',
  size = 36,
  onlineDot = false,
}: ClinicalAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = TONE_MAP[tone];
  const fontSize = Math.max(10, Math.round(size * 0.35));

  const showSprite = portrait && portrait !== 'hero' && !imgFailed;
  const showHero = portrait === 'hero' && !imgFailed;

  return (
    <span
      className="clin-avatar"
      style={{
        width: size,
        height: size,
        background: palette.bg,
        borderColor: palette.border,
        color: palette.fg,
        fontSize,
      }}
      title={name}
      aria-hidden="true"
    >
      {showHero ? (
        <img
          src="/assets/login-doctor.jpg"
          alt=""
          className="clin-avatar__photo"
          style={{ objectPosition: 'center 15%' }}
          onError={() => setImgFailed(true)}
        />
      ) : showSprite ? (
        <span
          className="clin-avatar__sprite"
          style={{
            backgroundImage: 'url(/assets/avatars-grid.jpg)',
            backgroundPosition: QUADRANT_POS[portrait],
          }}
        />
      ) : (
        <span>{initials}</span>
      )}
      {onlineDot && <span className="clin-avatar__dot" />}
    </span>
  );
}
