import { CheckBadgeIcon, LinkIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useEffect } from 'react';
import { useAtomValue } from 'jotai';
import { Link, useParams } from 'react-router-dom';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import Header from '../components/Header';
import ProfileMedia from '../components/media/ProfileMedia';
import ShareButton from '../components/sharing/ShareButton';
import VerifiedBadge from '../components/trust/VerifiedBadge';
import { getPublicTalent } from '../services/publicService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function externalUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function LinkList({ heading, items }: { heading: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{heading}</h3>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => {
          const safe = externalUrl(item);
          return (
            <li className="flex items-start gap-2 text-sm" key={item}>
              <LinkIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              {safe ? (
                <a className="link break-all" href={safe} rel="noopener noreferrer" target="_blank">
                  {item}
                </a>
              ) : (
                <span className="break-all text-ink-soft">{item}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PublicTalentPage() {
  const { id = '' } = useParams();
  const currentUser = useAtomValue(currentUserAtom);
  const { data: talent, isPending, error } = useQuery({
    queryKey: ['publicTalent', id],
    queryFn: () => getPublicTalent(id),
    enabled: Boolean(id),
    retry: false,
  });

  useEffect(() => {
    if (!talent) return;
    const previousTitle = document.title;
    document.title = `${talent.fullName} | Crew Finder`;
    return () => {
      document.title = previousTitle;
    };
  }, [talent]);

  let content;
  if (isPending) {
    content = <div className="empty">Loading profile…</div>;
  } else if (error || !talent) {
    const notFound = (error as AxiosError | null)?.response?.status === 404;
    content = (
      <div className="empty">
        <p className="font-medium text-ink">
          {notFound ? 'This profile is not available.' : 'Could not load this profile. Please try again.'}
        </p>
      </div>
    );
  } else {
    const hasPortfolio =
      talent.showcasePics?.length ||
      talent.links?.length ||
      talent.showcaseVids?.length ||
      talent.certifications?.length;
    content = (
      <div className="space-y-6">
        <article className="card">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center md:p-8">
            {talent.avatar ? (
              <img
                alt=""
                className="h-24 w-24 shrink-0 rounded-full object-cover ring-4 ring-brand-50"
                src={externalUrl(talent.avatar) || ''}
              />
            ) : (
              <span className="avatar h-24 w-24 text-3xl ring-4 ring-brand-50">{talent.fullName.charAt(0)}</span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="page-title">{talent.fullName}</h1>
                <VerifiedBadge verification={talent.verification} className="h-6" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
                {talent.talent && <span className="badge-brand px-3 py-1 text-sm">{talent.talent}</span>}
                {talent.address && (
                  <span className="flex items-center gap-1.5">
                    <MapPinIcon className="h-4 w-4 text-ink-muted" />
                    {talent.address.region},{' '}
                    {talent.address.country === 'ET' ? 'Ethiopia' : talent.address.country}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0">
              <ShareButton kind="talent" id={talent._id} title={talent.fullName} />
            </div>
          </div>
          {Boolean(talent.bio || talent.otherTalents?.length) && (
            <div className="space-y-5 border-t border-line-soft p-6 md:p-8">
              {talent.bio && (
                <div>
                  <h2 className="section-title">About</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft md:text-base">
                    {talent.bio}
                  </p>
                </div>
              )}
              {talent.otherTalents?.length ? (
                <div>
                  <h3 className="text-sm font-semibold text-ink">Other talents</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {talent.otherTalents.map((other) => (
                      <span className="badge-neutral px-3 py-1 text-sm" key={other}>
                        {capitalizeFirstLetter(other)}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </article>

        <section className="card-pad space-y-5">
          <h2 className="section-title">Portfolio and credentials</h2>
          {talent.showcasePics?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {talent.showcasePics.map((photo, index) => (
                <img
                  alt={`${talent.fullName} showcase ${index + 1}`}
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                  key={`${photo}${index}`}
                  loading="lazy"
                  src={externalUrl(photo) || ''}
                />
              ))}
            </div>
          ) : null}
          {talent.links?.length ? <LinkList heading="Portfolio links" items={talent.links} /> : null}
          {talent.showcaseVids?.length ? <LinkList heading="Video work" items={talent.showcaseVids} /> : null}
          {talent.certifications?.length ? (
            <div>
              <h3 className="text-sm font-semibold text-ink">Certifications</h3>
              <ul className="mt-2 space-y-1.5">
                {talent.certifications.map((item) => (
                  <li className="flex items-start gap-2 text-sm text-ink-soft" key={item}>
                    <CheckBadgeIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {!hasPortfolio && <p className="text-sm text-ink-muted">No work samples or credentials added yet.</p>}
        </section>

        <ProfileMedia userId={talent._id} isOwner={false} />

        {!currentUser && (
          <section className="rounded-card bg-brand-600 p-6 text-white md:flex md:items-center md:justify-between md:p-8">
            <div>
              <h2 className="text-lg font-semibold">Find talent like {talent.fullName.split(' ')[0]}</h2>
              <p className="mt-1 text-sm text-brand-100">
                Join Crew Finder to post auditions, discover crews and get discovered.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 md:mt-0 md:shrink-0">
              <Link className="btn bg-white text-brand-700 hover:bg-brand-50" to="/signup">
                Sign up free
              </Link>
              <Link className="btn text-white hover:bg-brand-700" to="/login">
                Sign in
              </Link>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 md:px-6">{content}</main>
    </>
  );
}

export default PublicTalentPage;
