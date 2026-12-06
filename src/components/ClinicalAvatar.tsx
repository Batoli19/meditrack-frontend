import { useState } from 'react';

export type PortraitSlot = string;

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

const LEGACY_SLOT_MAP: Record<string, string> = {
  q1: '/assets/people/doc-dube.jpg',
  q2: '/assets/people/doc-moagi.jpg',
  q3: '/assets/people/pat-naledi.jpg',
  q4: '/assets/people/doc-molefe.jpg',
  hero: '/assets/people/doc-ndlovu.jpg',
};

export function resolvePortraitSrc(portrait?: string): string | null {
  if (!portrait) return null;
  if (portrait.startsWith('/') || portrait.startsWith('http')) return portrait;
  return LEGACY_SLOT_MAP[portrait] ?? null;
}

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
  const photoSrc = !imgFailed ? resolvePortraitSrc(portrait) : null;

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
      {photoSrc ? (
        <img
          src={photoSrc}
          alt=""
          className="clin-avatar__photo"
          style={{ objectPosition: 'center 15%' }}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span>{initials}</span>
      )}
      {onlineDot && <span className="clin-avatar__dot" />}
    </span>
  );
}
