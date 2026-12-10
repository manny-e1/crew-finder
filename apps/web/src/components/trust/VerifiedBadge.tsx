import { CheckBadgeIcon } from '@heroicons/react/24/solid';
import type { Verification } from '@crew-finder/contracts';
import { Verification as VerificationEnum } from '../../enums/enums';

const colors: Record<Verification, string> = {
  [VerificationEnum.FAMOUS]: 'text-blue-500',
  [VerificationEnum.ENDORSED]: 'text-black',
  [VerificationEnum.VERIFIED]: 'text-emerald-600',
};

const labels: Record<Verification, string> = {
  [VerificationEnum.FAMOUS]: 'Famous',
  [VerificationEnum.ENDORSED]: 'Endorsed',
  [VerificationEnum.VERIFIED]: 'Verified',
};

function VerifiedBadge({
  verification,
  className = 'h-4',
}: {
  verification?: Verification;
  className?: string;
}) {
  if (!verification || !colors[verification]) return null;
  return (
    <CheckBadgeIcon
      aria-label={labels[verification]}
      className={`${className} ${colors[verification]}`}
      role="img"
    />
  );
}

export default VerifiedBadge;
