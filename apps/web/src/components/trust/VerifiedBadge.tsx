import { CheckBadgeIcon } from '@heroicons/react/24/solid';
import type { Verification } from '@crew-finder/contracts';
import { Verification as VerificationEnum } from '../../enums/enums';

const colors: Record<Verification, string> = {
  [VerificationEnum.FAMOUS]: 'text-amber-500',
  [VerificationEnum.ENDORSED]: 'text-brand-800',
  [VerificationEnum.VERIFIED]: 'text-brand-600',
};

const labels: Record<Verification, string> = {
  [VerificationEnum.FAMOUS]: 'Notable',
  [VerificationEnum.ENDORSED]: 'Endorsed by peers',
  [VerificationEnum.VERIFIED]: 'Verified',
};

function VerifiedBadge({
  verification,
  className = 'h-4 w-4',
}: {
  verification?: Verification;
  className?: string;
}) {
  if (!verification || !colors[verification]) return null;
  return (
    <CheckBadgeIcon
      aria-label={labels[verification]}
      className={`inline-block shrink-0 ${className} ${colors[verification]}`}
      aria-hidden={false}
      role="img"
      title={labels[verification]}
    />
  );
}

export default VerifiedBadge;
