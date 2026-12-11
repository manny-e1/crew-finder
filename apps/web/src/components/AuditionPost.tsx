import {
  CakeIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  HandThumbUpIcon,
  HeartIcon,
  MapPinIcon,
  UserIcon,
  ViewColumnsIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { ComponentType, MouseEvent, ReactNode, SVGProps, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CurrentUser } from '../atoms/localStorageAtoms';
import { Status } from '../enums/enums';
import { getApplicationsForAuditionPosts } from '../services/applicationService';
import { IAuditionPost } from '../services/auditionPostService';
import { checkFavorite, favoriteAuditionPost, FavoriteParams } from '../services/favoriteService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';
import VerifiedBadge from './trust/VerifiedBadge';
import ShareButton from './sharing/ShareButton';
import PostProject from './projects/PostProject';

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-ink-muted">{label}</dt>
        <dd className="text-sm font-medium text-ink">{children || '—'}</dd>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-semibold text-ink">{value ?? 0}</dd>
    </div>
  );
}

function AuditionPost({
  auditionPost,
  currentUser,
}: {
  auditionPost: IAuditionPost;
  currentUser: CurrentUser | null;
}) {
  const navigate = useNavigate();
  const isOwner = currentUser?.id === auditionPost?.author?._id;

  const { data: applications } = useQuery({
    queryKey: ['applications', auditionPost._id],
    queryFn: () => getApplicationsForAuditionPosts(auditionPost._id),
    enabled: auditionPost._id !== undefined
  });

  const { data: checkResponse, refetch } = useQuery({
    queryKey: ['favorites', auditionPost._id],
    queryFn: () => checkFavorite(auditionPost._id),
    enabled: auditionPost._id !== undefined
  });

  const { isPending, mutate, error } = useMutation<
    any,
    AxiosError<{ message: string }>,
    FavoriteParams
  >({ mutationFn: favoriteAuditionPost, onSuccess: (_) => {
      refetch();
    } });

  const shortlistedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.SHORTLISTED
      ).length,
    [applications]
  );
  const bookedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.BOOKED
      ).length,
    [applications]
  );
  const rejectedApplicationsCount = useMemo(
    () =>
      applications?.filter(
        (application) => application.applicationStatus === Status.REJECTED
      ).length,
    [applications]
  );

  const favoriteHandler = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const favorited = checkResponse?.message === 'Found';
    mutate({ auditionPostId: auditionPost._id, favorited });
  };

  const isSaved = checkResponse?.message === 'Found';
  const postedOn = new Date(auditionPost.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const aboutAuthor = (
    <section className="card-pad">
      <h2 className="section-title">About the author</h2>
      <div
        className="mt-4 flex cursor-pointer items-center gap-3"
        onClick={() => navigate(`/profile/${auditionPost?.author?._id}`)}
      >
        <span className="avatar h-11 w-11 text-sm">
          {auditionPost.author?.fullName?.charAt(0)?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <span className="flex items-center gap-1.5">
            <Link
              to={`/profile/${auditionPost?.author?._id}`}
              className="truncate font-medium text-ink hover:text-brand-700"
              onClick={(e) => e.stopPropagation()}
            >
              {auditionPost.author?.fullName}
            </Link>
            <VerifiedBadge verification={auditionPost.author?.verification} />
          </span>
          <p className="text-xs text-ink-muted">
            {[auditionPost.author?.address?.region, auditionPost.author?.address?.country]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-line-soft border-t border-line-soft">
        <StatRow label="Posts" value={2} />
        <StatRow label="Country" value={auditionPost.author?.address?.country || '—'} />
        <StatRow label="Region" value={auditionPost.author?.address?.region || '—'} />
      </dl>
    </section>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <article className="card-pad">
          {auditionPost?.talents?.length ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {auditionPost.talents.map((talent) => (
                <span key={talent} className="badge-brand">
                  {capitalizeFirstLetter(talent)}
                </span>
              ))}
            </div>
          ) : null}
          <h1 className="page-title">{auditionPost.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
            <span className="flex items-center gap-1.5">
              Posted by
              <Link
                to={`/profile/${auditionPost?.author?._id}`}
                className="link"
              >
                {auditionPost.author?.fullName}
              </Link>
              <VerifiedBadge verification={auditionPost.author?.verification} />
            </span>
            <span className="flex items-center gap-1.5 text-ink-muted">
              <CalendarDaysIcon className="h-4 w-4" aria-hidden="true" />
              {postedOn}
            </span>
          </div>
          <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-ink">
            {auditionPost.text}
          </p>
        </article>

        <section className="card-pad">
          <h2 className="section-title">Preferred qualifications</h2>
          <dl className="mt-2 grid gap-x-6 divide-y divide-line-soft sm:grid-cols-2 sm:divide-y-0">
            <DetailRow icon={UserIcon} label="Gender">
              {capitalizeFirstLetter(auditionPost?.gender?.join(', '))}
            </DetailRow>
            <DetailRow icon={CakeIcon} label="Age">
              {auditionPost?.ageRange?.min + '–' + auditionPost?.ageRange?.max}
            </DetailRow>
            <DetailRow icon={ChatBubbleLeftRightIcon} label="Language">
              {capitalizeFirstLetter(auditionPost?.languages?.join(', '))}
            </DetailRow>
            <DetailRow icon={MapPinIcon} label="Region">
              {auditionPost?.region}
            </DetailRow>
            <DetailRow icon={HandThumbUpIcon} label="Endorsement count">
              {String(auditionPost?.endorsementCount ?? 0)}
            </DetailRow>
          </dl>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {!isOwner && (
          <div className="card-pad space-y-3">
            {auditionPost.isAcceptingApplication ? (
              <span className="badge-brand">Accepting applications</span>
            ) : (
              <span className="badge-neutral">Applications closed</span>
            )}
            {auditionPost.isAcceptingApplication ? (
              <Link
                className="btn-primary w-full"
                to={`/auditions/${auditionPost._id}/apply`}
              >
                Submit an application
              </Link>
            ) : (
              <button className="btn-secondary w-full" disabled type="button">
                Applications closed
              </button>
            )}
            <button
              className="btn-secondary w-full"
              onClick={favoriteHandler}
              type="button"
            >
              {isPending ? (
                <span>Loading...</span>
              ) : (
                <>
                  {isSaved ? (
                    <HeartSolidIcon className="h-5 w-5 text-brand-600" aria-hidden="true" />
                  ) : (
                    <HeartIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>{isSaved ? 'Unsave' : 'Save'}</span>
                </>
              )}
            </button>
            {error && (
              <p className="field-error">
                {(error as import('axios').AxiosError<any>).response?.data['message']}
              </p>
            )}
          </div>
        )}

        {isOwner && (
          <div className="card-pad space-y-3">
            <p className="text-sm text-ink-soft">
              <span className="text-2xl font-semibold text-ink">
                {auditionPost.applicationCount}
              </span>{' '}
              {auditionPost.applicationCount === 1 ? 'application' : 'applications'}
            </p>
            <Link
              className="btn-primary w-full"
              to={`/auditions/${auditionPost._id}/pipeline`}
            >
              <ViewColumnsIcon className="h-5 w-5" aria-hidden="true" />
              Open pipeline board
            </Link>
          </div>
        )}

        <div className="card">
          <ShareButton
            kind="audition"
            id={auditionPost._id}
            title={auditionPost.title}
          />
          <PostProject
            auditionPostId={auditionPost._id}
            projectId={auditionPost.project}
            isOwner={isOwner}
          />
        </div>

        <section className="card-pad">
          <h2 className="section-title">Activity on this audition</h2>
          <dl className="mt-2 divide-y divide-line-soft">
            <StatRow label="Applications" value={auditionPost.applicationCount} />
            <StatRow label="Shortlisted" value={shortlistedApplicationsCount} />
            <StatRow label="Booked" value={bookedApplicationsCount} />
            <StatRow label="Rejected" value={rejectedApplicationsCount} />
            <StatRow
              label="Accepting applications"
              value={auditionPost.isAcceptingApplication ? 'Yes' : 'No'}
            />
          </dl>
        </section>

        {aboutAuthor}
      </aside>
    </div>
  );
}

export default AuditionPost;
