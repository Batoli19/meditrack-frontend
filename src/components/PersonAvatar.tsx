export type AvatarPersona =
  | 'ethan'
  | 'liam'
  | 'noah'
  | 'ava'
  | 'mia'
  | 'sophia'
  | 'lucas'
  | 'mason'
  | 'justin'
  | 'emily';

interface PersonAvatarProps {
  persona: AvatarPersona;
  name: string;
  size?: number;
  className?: string;
}

const PALETTES: Record<
  AvatarPersona,
  { bg: string; skin: string; hair: string; shirt: string; accent: string }
> = {
  ethan: { bg: '#ffbe3b', skin: '#f2b895', hair: '#2c1e18', shirt: '#ea580c', accent: '#fff3c4' },
  liam: { bg: '#e2e8f0', skin: '#f5cba7', hair: '#1e293b', shirt: '#0f172a', accent: '#cbd5e1' },
  noah: { bg: '#bae6fd', skin: '#e8b490', hair: '#0f172a', shirt: '#0284c7', accent: '#e0f2fe' },
  ava: { bg: '#fde68a', skin: '#f5c6a5', hair: '#1f2937', shirt: '#16a34a', accent: '#fef3c7' },
  mia: { bg: '#fed7aa', skin: '#f6d0b3', hair: '#92400e', shirt: '#6366f1', accent: '#ffedd5' },
  sophia: { bg: '#fecdd3', skin: '#f2bfa0', hair: '#31102f', shirt: '#be123c', accent: '#ffe4e6' },
  lucas: { bg: '#d1fae5', skin: '#d89b72', hair: '#18181b', shirt: '#047857', accent: '#ecfdf5' },
  mason: { bg: '#e0e7ff', skin: '#f3c6a8', hair: '#312e81', shirt: '#4f46e5', accent: '#eef2ff' },
  justin: { bg: '#fef08a', skin: '#8d5524', hair: '#111827', shirt: '#d97706', accent: '#fef9c3' },
  emily: { bg: '#ddd6fe', skin: '#ecc1a1', hair: '#3f2e3e', shirt: '#6d28d9', accent: '#ede9fe' },
};

export function PersonAvatar({ persona, name, size = 36, className = '' }: PersonAvatarProps) {
  const p = PALETTES[persona] ?? PALETTES.emily;
  const isLongHair = persona === 'ava' || persona === 'mia' || persona === 'sophia' || persona === 'emily';

  return (
    <span
      className={`person-avatar ${className}`}
      style={{ width: size, height: size }}
      title={name}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
        <circle cx="24" cy="24" r="24" fill={p.bg} />
        <circle cx="35" cy="11" r="7" fill={p.accent} opacity="0.45" />
        {isLongHair && <path d="M13 21c0-7 4.8-12 11-12s11 5 11 12v13H13V21Z" fill={p.hair} />}
        <path d="M10 48c1.5-8.5 7.2-13 14-13s12.5 4.5 14 13H10Z" fill={p.shirt} />
        <rect x="21" y="28" width="6" height="7" rx="3" fill={p.skin} />
        <circle cx="24" cy="21" r="8.2" fill={p.skin} />
        {isLongHair ? (
          <path
            d="M15.5 20c.5-6 4.2-9.5 8.8-9.5 4.5 0 8 3.2 8.4 9.2-2.2-2.6-4.8-3.8-8.2-3.8-3.5 0-6.5 1.4-9 4.1Z"
            fill={p.hair}
          />
        ) : (
          <path
            d="M15.8 19.5c.3-5.6 3.8-9 8.2-9s7.9 3.4 8.2 9c-1.8-2.2-4.8-3.3-8.2-3.3-3.4 0-6.4 1.1-8.2 3.3Z"
            fill={p.hair}
          />
        )}
        <circle cx="21" cy="21.5" r="1" fill="#1e293b" />
        <circle cx="27" cy="21.5" r="1" fill="#1e293b" />
        <path
          d="M21.5 25c1.4 1.2 3.6 1.2 5 0"
          stroke="#7c2d12"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
