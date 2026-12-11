import { BriefcaseIcon, EnvelopeIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { IUser } from '../services/userService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';
import CatagoryButton from './CategoryButton';
import VerifiedBadge from './trust/VerifiedBadge';
import { Link } from 'react-router-dom';

function UsersList({ user }: { user: IUser }) {
  const initials =
    user.fullName
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';

  return (
    <article className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
      {user.avatar ? (
        <img
          src={user.avatar}
          alt=""
          className="h-16 w-16 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="avatar h-16 w-16 text-lg">
          {initials}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[17px] font-medium text-ink">
            <Link to={`/profile/${user._id}`} className="hover:text-brand-700 hover:underline">
              {user.fullName}
            </Link>
          </h3>
          <VerifiedBadge className="h-4 w-4" verification={user.verification} />
          {user.role && (
            <span className="badge-neutral">{capitalizeFirstLetter(user.role.replace(/_/g, ' '))}</span>
          )}
        </div>
        {user.talent && (
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-ink-soft">
            <BriefcaseIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
            {capitalizeFirstLetter(user.talent)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-soft">
          {user.email && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <EnvelopeIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-muted" />
              <span className="truncate">{user.email}</span>
            </span>
          )}
          {user.phoneNumber && (
            <span className="inline-flex items-center gap-1.5">
              <PhoneIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
              {user.phoneNumber}
            </span>
          )}
        </div>
        {user.otherTalents && user.otherTalents.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-ink-muted">Other talents</p>
            <div className="flex flex-wrap gap-2">
              {user.otherTalents.map((otherTalent, idx) => (
                <CatagoryButton
                  key={`${otherTalent}${idx}`}
                  text={capitalizeFirstLetter(otherTalent)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default UsersList;
