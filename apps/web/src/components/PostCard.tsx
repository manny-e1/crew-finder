import { formatDistanceToNow } from 'date-fns';
import {
  ClockIcon,
  DocumentTextIcon,
  LanguageIcon,
  MapPinIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import CatagoryButton from './CategoryButton';
import VerifiedBadge from './trust/VerifiedBadge';
import { IAuditionPost } from '../services/auditionPostService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function PostCard({
  auditionPost,
  fromSearch,
}: {
  auditionPost: IAuditionPost;
  fromSearch?: boolean;
}) {
  const author = auditionPost.author;
  const genders = auditionPost.gender?.map(capitalizeFirstLetter).join(', ');
  const ageRange = auditionPost.ageRange
    ? `${auditionPost.ageRange.min}–${auditionPost.ageRange.max} yrs`
    : '';
  const genderAndAge = [genders, ageRange].filter(Boolean).join(' · ');

  return (
    <article className="card p-5 transition-colors hover:border-brand-200 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[17px] font-medium leading-snug text-ink">
            <Link className="hover:text-brand-700" to={`/auditions/${auditionPost._id}`}>
              {auditionPost.title}
            </Link>
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink-muted">
            {author?.fullName && (
              <span className="inline-flex items-center gap-1 text-ink-soft">
                {author.fullName}
                <VerifiedBadge className="h-4 w-4" verification={author.verification} />
              </span>
            )}
            {author?.fullName && auditionPost.region && <span aria-hidden="true">·</span>}
            {auditionPost.region && (
              <span className="inline-flex items-center gap-1">
                <MapPinIcon aria-hidden="true" className="h-4 w-4" />
                {auditionPost.region}
              </span>
            )}
          </div>
        </div>
        <span
          className={`shrink-0 ${
            auditionPost.isAcceptingApplication ? 'badge-brand' : 'badge-neutral'
          }`}
        >
          {auditionPost.isAcceptingApplication ? 'Accepting applications' : 'Closed'}
        </span>
      </div>

      {auditionPost.text && (
        <p className="mt-3 text-sm leading-relaxed text-ink-soft line-clamp-2 lg:line-clamp-3">
          {auditionPost.text}
        </p>
      )}

      {auditionPost.talents?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {auditionPost.talents.map((talent) => (
            <CatagoryButton key={talent} text={talent} />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-4 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft">
          {genderAndAge && (
            <span className="inline-flex items-center gap-1.5">
              <UserIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
              {genderAndAge}
            </span>
          )}
          {auditionPost.languages?.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <LanguageIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
              {auditionPost.languages.join(', ')}
            </span>
          )}
          {auditionPost.createdAt && (
            <time
              className="inline-flex items-center gap-1.5"
              dateTime={new Date(auditionPost.createdAt).toISOString()}
            >
              <ClockIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
              Posted{' '}
              {formatDistanceToNow(new Date(auditionPost.createdAt), {
                addSuffix: true,
              })}
            </time>
          )}
          <span className="inline-flex items-center gap-1.5">
            <DocumentTextIcon aria-hidden="true" className="h-4 w-4 text-ink-muted" />
            {auditionPost.applicationCount}{' '}
            {auditionPost.applicationCount === 1 ? 'application' : 'applications'}
          </span>
        </div>
        <Link
          className={`${
            auditionPost.isAcceptingApplication ? 'btn-primary' : 'btn-secondary'
          } btn-sm shrink-0 self-start sm:self-auto`}
          to={`/auditions/${auditionPost._id}`}
        >
          {auditionPost.isAcceptingApplication ? 'View and apply' : 'View role'}
        </Link>
      </div>
    </article>
  );
}

export default PostCard;
