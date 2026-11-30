import { Icon } from './Icons';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className={`brand-logo ${compact ? 'brand-logo--compact' : ''}`}>
      <span className="brand-logo__mark" aria-hidden="true">
        <Icon name="plus" size={compact ? 17 : 19} />
      </span>
      <span className="brand-logo__wordmark">
        MediClinic<span className="brand-logo__accent">Track</span>
      </span>
    </div>
  );
}
