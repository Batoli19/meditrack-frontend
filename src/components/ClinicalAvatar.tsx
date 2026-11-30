interface ClinicalAvatarProps {
  initials: string;
  tone?: 'emerald' | 'blue' | 'indigo' | 'teal' | 'slate' | 'amber';
  size?: number;
  onlineDot?: boolean;
}

const TONE_MAP: Record<
  NonNullable<ClinicalAvatarProps['tone']>,
  { bg: string; border: string; fg: string }
> = {
  emerald: { bg: '#ecfdf5', border: '#a7f3d0', fg: '#047857' },
  blue: { bg: '#eff6ff', border: '#bfdbfe', fg: '#1d4ed8' },
  indigo: { bg: '#eef2ff', border: '#c7d2fe', fg: '#4338ca' },
  teal: { bg: '#f0fdfa', border: '#99f6e4', fg: '#0f766e' },
  slate: { bg: '#f1f5f9', border: '#cbd5e1', fg: '#334155' },
  amber: { bg: '#fffbeb', border: '#fde68a', fg: '#b45309' },
};

export function ClinicalAvatar({
  initials,
  tone = 'emerald',
  size = 36,
  onlineDot = false,
}: ClinicalAvatarProps) {
  const palette = TONE_MAP[tone];
  const fontSize = Math.max(10, Math.round(size * 0.35));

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
      aria-hidden="true"
    >
      <span>{initials}</span>
      {onlineDot && <span className="clin-avatar__dot" />}
    </span>
  );
}
