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
  | 'userPlus'
  | 'file'
  | 'fileCheck'
  | 'clock'
  | 'chart'
  | 'bell'
  | 'signOut'
  | 'close'
  | 'eye'
  | 'eyeOff'
  | 'search'
  | 'sliders'
  | 'sparkles'
  | 'settings'
  | 'send'
  | 'paperclip'
  | 'mic'
  | 'image'
  | 'flag'
  | 'palm'
  | 'chevronDown'
  | 'clipboard';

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
      {name === 'home' && <path d="m4 10.5 8-6.5 8 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9.5Z" />}
      {name === 'calendar' && (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path d="M8 3v4m8-4v4M3.5 10h17" />
        </>
      )}
      {name === 'users' && (
        <>
          <path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7.5" r="3.5" />
          <path d="M22 20v-2a4 4 0 0 0-3-3.85M15.5 4.2a3.5 3.5 0 0 1 0 6.6" />
        </>
      )}
      {name === 'userPlus' && (
        <>
          <path d="M15 20v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8" cy="7.5" r="3.5" />
          <path d="M19 8v6m-3-3h6" />
        </>
      )}
      {name === 'file' && (
        <>
          <path d="M6 2.5h8.5L19 7v14.5H6Z" />
          <path d="M14 2.5V7h4.5M9 12h6m-6 4h6" />
        </>
      )}
      {name === 'fileCheck' && (
        <>
          <path d="M14 2.5H6.5A1.5 1.5 0 0 0 5 4v16a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 20V7.5L14 2.5Z" />
          <path d="M14 2.5V8h5M9 14.5l2 2 4-4.5" />
        </>
      )}
      {name === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v4.8l3.2 1.9" />
        </>
      )}
      {name === 'chart' && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
          <path d="M8.5 16v-4m3.5 4V8m3.5 8v-6" />
        </>
      )}
      {name === 'bell' && <path d="M18 8.5a6 6 0 0 0-12 0c0 5.5-2 6.5-2 6.5h16s-2-1-2-6.5M10.3 19a2 2 0 0 0 3.4 0" />}
      {name === 'signOut' && <path d="M9 3.5H5a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 5 20.5h4M15 7.5 19.5 12 15 16.5M9 12h10.5" />}
      {name === 'close' && <path d="M18 6 6 18M6 6l12 12" />}
      {name === 'eye' && (
        <>
          <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
      {name === 'eyeOff' && (
        <>
          <path d="M17.9 17.9A10.6 10.6 0 0 1 12 19.5C5.6 19.5 2 12 2 12a18.2 18.2 0 0 1 5.1-5.9M9.9 4.7A10.4 10.4 0 0 1 12 4.5c6.4 0 10 7.5 10 7.5a18.5 18.5 0 0 1-2.2 3.3M3 3l18 18" />
        </>
      )}
      {name === 'search' && (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </>
      )}
      {name === 'sliders' && (
        <path d="M4 7h9m4 0h3M13 5v4M4 17h3m4 0h9M10 15v4" />
      )}
      {name === 'sparkles' && (
        <path d="m12 3 1.7 4.6L18.3 9l-4.6 1.7L12 15.3l-1.7-4.6L5.7 9l4.6-1.4L12 3Zm6.5 11.5.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
      )}
      {name === 'settings' && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
        </>
      )}
      {name === 'send' && <path d="m21 3-9.5 18-2.8-7.7L1 10.5 21 3Zm0 0L8.7 13.3" />}
      {name === 'paperclip' && (
        <path d="m21.4 11.1-8.8 8.8a5.5 5.5 0 0 1-7.8-7.8l8.8-8.8a3.7 3.7 0 0 1 5.2 5.2l-8.8 8.8a1.8 1.8 0 0 1-2.6-2.6l8.1-8.1" />
      )}
      {name === 'mic' && (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </>
      )}
      {name === 'image' && (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m20.5 15.5-4.5-4.5L7 19.5" />
        </>
      )}
      {name === 'flag' && <path d="M5 21V4m0 0h11.5l-2 4 2 4H5" />}
      {name === 'palm' && (
        <path d="M12 21v-9m0 0c-2-3.5-6-4-8-1.5 2.5-.5 5.5.2 8 1.5Zm0 0c2-3.5 6-4 8-1.5-2.5-.5-5.5.2-8 1.5Zm0 0c-1-4-4.5-6.5-7.5-5.5 2.8.4 5.5 2.2 7.5 5.5Zm0 0c1-4 4.5-6.5 7.5-5.5-2.8.4-5.5 2.2-7.5 5.5Z" />
      )}
      {name === 'chevronDown' && <path d="m6 9 6 6 6-6" />}
      {name === 'clipboard' && (
        <>
          <rect x="5" y="4" width="14" height="17" rx="2.5" />
          <path d="M9 4.5h6M8.5 11h7M8.5 15h4.5" />
        </>
      )}
    </svg>
  );
}

export function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.6Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.7A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.3 13.8a6 6 0 0 1 0-3.6V7.5H2.9a10 10 0 0 0 0 9l3.4-2.7Z"
      />
      <path
        fill="#EA4335"
        d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.5l3.4 2.7C7.1 7.8 9.4 6 12 6Z"
      />
    </svg>
  );
}
