import type { SVGProps } from 'react';

export type IconName =
  | 'plus'
  | 'heart'
  | 'shield'
  | 'check'
  | 'arrowRight'
  | 'arrowUpRight'
  | 'home'
  | 'calendar'
  | 'users'
  | 'file'
  | 'clock'
  | 'chart'
  | 'bell'
  | 'signOut'
  | 'close';

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 18, className, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {name === 'plus' && <path d="M12 5v14M5 12h14" />}
      {name === 'heart' && (
        <path d="M20 5.5c-2.6-2.6-5.8-.5-8 2-2.2-2.5-5.4-4.6-8-2-4.8 4.8 8 14.5 8 14.5s12.8-9.7 8-14.5Z" />
      )}
      {name === 'shield' && (
        <>
          <path d="m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5Z" />
          <path d="m8.5 11.5 2.5 2.5 4.5-5" />
        </>
      )}
      {name === 'check' && <path d="m5 12.5 4.2 4.2L19 7" />}
      {name === 'arrowRight' && <path d="M4 12h16m-6-6 6 6-6 6" />}
      {name === 'arrowUpRight' && <path d="M7 17 17 7M9 7h8v8" />}
      {name === 'home' && <path d="m3 10 9-7 9 7v10H3Zm6 10v-7h6v7" />}
      {name === 'calendar' && (
        <>
          <rect x="4" y="5" width="16" height="16" rx="2" />
          <path d="M8 2v6m8-6v6M4 10h16" />
        </>
      )}
      {name === 'users' && (
        <>
          <path d="M16 21v-2.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V21" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2.5a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      )}
      {name === 'file' && (
        <>
          <path d="M6 2h9l4 4v16H6Z" />
          <path d="M14 2v6h5M9 12h7m-7 4h7" />
        </>
      )}
      {name === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 7.5v5l3.2 2" />
        </>
      )}
      {name === 'chart' && <path d="M4 3v18h18M8 16v-5m5 5V6m5 10V9" />}
      {name === 'bell' && <path d="M18 8a6 6 0 0 0-12 0v6.5L4 17h16l-2-2.5ZM10 20.5h4" />}
      {name === 'signOut' && <path d="M9 3H4v18h5m5-14 5 5-5 5M8 12h11" />}
      {name === 'close' && <path d="M18 6 6 18M6 6l12 12" />}
    </svg>
  );
}
