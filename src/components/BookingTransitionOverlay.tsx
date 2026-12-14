import { MediTrackEmblem } from './BrandLogo';

interface BookingTransitionOverlayProps {
  open: boolean;
  label?: string;
}

export function BookingTransitionOverlay({
  open,
  label = 'Checking live health care specialist availability...',
}: BookingTransitionOverlayProps) {
  if (!open) return null;

  return (
    <div className="mt-loader-backdrop" role="status" aria-live="polite" aria-label={label}>
      <div className="mt-loader-card">
        <div className="mt-loader-orb">
          <span className="mt-loader-ring" aria-hidden="true" />
          <span className="mt-loader-ring mt-loader-ring--inner" aria-hidden="true" />
          <span className="mt-loader-core">
            <MediTrackEmblem size={24} color="#2563eb" />
          </span>
        </div>
        <div className="mt-loader-copy">
          <strong>MediTrack</strong>
          <span>{label}</span>
        </div>
        <div className="mt-loader-bar" aria-hidden="true">
          <div className="mt-loader-bar__fill" />
        </div>
      </div>
    </div>
  );
}
