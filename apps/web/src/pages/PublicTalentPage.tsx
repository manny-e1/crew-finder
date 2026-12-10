import { MapPinIcon } from '@heroicons/react/24/solid';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import CategoryButton from '../components/CategoryButton';
import Header from '../components/Header';
import ProfileMedia from '../components/media/ProfileMedia';
import ShareButton from '../components/sharing/ShareButton';
import VerifiedBadge from '../components/trust/VerifiedBadge';
import { getPublicTalent } from '../services/publicService';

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
      <h3 className="font-semibold">{heading}</h3>
      <ul className="mt-1 list-inside list-disc space-y-1">
        {items.map((item) => {
          const safe = externalUrl(item);
          return (
            <li key={item}>
              {safe ? (
                <a className="break-all text-indigo-700 underline" href={safe} rel="noopener noreferrer" target="_blank">
                  {item}
                </a>
              ) : (
                <span className="break-all">{item}</span>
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
    content = <p className="p-5 text-center">Loading…</p>;
  } else if (error || !talent) {
    const notFound = (error as AxiosError | null)?.response?.status === 404;
    content = (
      <p className="p-5 text-center">
        {notFound ? 'This profile is not available.' : 'Could not load this profile. Please try again.'}
      </p>
    );
  } else {
    const hasPortfolio =
      talent.showcasePics?.length ||
      talent.links?.length ||
      talent.showcaseVids?.length ||
      talent.certifications?.length;
    content = (
      <article className="border bg-white">
        <div className="flex items-center border-b-2 px-5 py-4">
          {talent.avatar ? (
            <img alt="" className="h-20 w-20 rounded-full object-cover" src={externalUrl(talent.avatar) || ''} />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-200 text-2xl text-gray-600">
              {talent.fullName.charAt(0)}
            </div>
          )}
          <div className="pl-4 sm:pl-8">
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl">{talent.fullName}</h1>
              <VerifiedBadge verification={talent.verification} className="h-6" />
              <ShareButton kind="talent" id={talent._id} title={talent.fullName} />
            </div>
            {talent.address && (
              <p className="flex items-center text-sm">
                <MapPinIcon className="h-4 pr-1 text-blue-600" />
                {talent.address.region},{' '}
                {talent.address.country === 'ET' ? 'Ethiopia' : talent.address.country}
              </p>
            )}
          </div>
        </div>
        <div className="space-y-3 border-b-2 px-5 py-4">
          {talent.talent && <h2 className="text-xl font-bold">{talent.talent}</h2>}
          {talent.bio && <p className="whitespace-pre-line text-sm font-light md:text-base">{talent.bio}</p>}
          {talent.otherTalents?.length ? (
            <div>
              <h3 className="font-semibold">Other talents</h3>
              <div className="mt-1 flex flex-wrap">
                {talent.otherTalents.map((other) => (
                  <CategoryButton key={other} text={other} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <section className="space-y-4 border-b-2 px-5 py-4">
          <h2 className="text-xl font-bold">Portfolio and credentials</h2>
          {talent.showcasePics?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {talent.showcasePics.map((photo, index) => (
                <img
                  alt={`${talent.fullName} showcase ${index + 1}`}
                  className="h-40 w-full rounded-lg object-cover"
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
              <h3 className="font-semibold">Certifications</h3>
              <ul className="mt-1 list-inside list-disc space-y-1 text-gray-700">
                {talent.certifications.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {!hasPortfolio && <p className="text-sm text-gray-500">No work samples or credentials added yet.</p>}
        </section>
        <ProfileMedia userId={talent._id} isOwner={false} />
      </article>
    );
  }

  return (
    <>
      <Header />
      <main className="mx-auto mt-5 max-w-5xl px-2 pb-10">{content}</main>
    </>
  );
}

export default PublicTalentPage;
