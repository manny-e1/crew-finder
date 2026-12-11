import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarIcon } from '@heroicons/react/24/outline';
import Header from '../components/Header';
import ShareButton from '../components/sharing/ShareButton';
import VerifiedBadge from '../components/trust/VerifiedBadge';
import { getPublicAuditionPost } from '../services/publicService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-canvas px-4 py-3">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}

function PublicAuditionPage() {
  const { id = '' } = useParams();
  const { data: post, isPending, error } = useQuery({
    queryKey: ['publicAuditionPost', id],
    queryFn: () => getPublicAuditionPost(id),
    enabled: Boolean(id),
    retry: false,
  });

  useEffect(() => {
    if (!post) return;
    const previousTitle = document.title;
    document.title = `${post.title} | Crew Finder`;
    return () => {
      document.title = previousTitle;
    };
  }, [post]);

  let content;
  if (isPending) {
    content = <div className="empty">Loading audition…</div>;
  } else if (error || !post) {
    const notFound = (error as AxiosError | null)?.response?.status === 404;
    content = (
      <div className="empty">
        <p className="font-medium text-ink">
          {notFound ? 'This audition is no longer available.' : 'Could not load this audition. Please try again.'}
        </p>
        <Link className="btn-secondary mt-5" to="/">
          Browse auditions
        </Link>
      </div>
    );
  } else {
    content = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="card overflow-hidden">
          <header className="p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-brand">Audition</span>
              {post.project && <span className="badge-neutral">{post.project.title}</span>}
            </div>
            <h1 className="page-title mt-3">{post.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted">
              <CalendarIcon className="h-4 w-4" />
              Posted {new Date(post.createdAt).toLocaleDateString()}
            </p>
            {post.talents.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {post.talents.map((talent) => (
                  <span className="badge-neutral px-3 py-1 text-sm" key={talent}>
                    {capitalizeFirstLetter(talent)}
                  </span>
                ))}
              </div>
            )}
          </header>
          <section className="border-t border-line-soft p-6 md:p-8">
            <h2 className="section-title">About the role</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft sm:text-base">
              {post.text}
            </p>
          </section>
          <section className="border-t border-line-soft p-6 md:p-8">
            <h2 className="section-title">Preferred qualifications</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Detail label="Gender" value={capitalizeFirstLetter(post.gender.join(', '))} />
              <Detail label="Region" value={post.region} />
              <Detail label="Language" value={capitalizeFirstLetter(post.languages.join(', '))} />
              <Detail label="Age" value={`${post.ageRange.min}–${post.ageRange.max}`} />
              <Detail label="Applications" value={String(post.applicationCount)} />
            </dl>
          </section>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="card-pad">
            {post.isAcceptingApplication ? (
              <>
                <h2 className="section-title">Interested?</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Send your application in a few minutes. You'll need a free Crew Finder account.
                </p>
                <Link className="btn-primary mt-4 w-full" to={`/auditions/${post._id}/apply`}>
                  Apply now
                </Link>
                <p className="mt-3 text-center text-xs text-ink-muted">
                  New here?{' '}
                  <Link className="link" to="/signup">
                    Create an account
                  </Link>
                </p>
              </>
            ) : (
              <>
                <h2 className="section-title">Applications closed</h2>
                <p className="mt-1 text-sm text-ink-soft">This audition is no longer accepting applications.</p>
                <button className="btn-secondary mt-4 w-full" disabled type="button">
                  Applications closed
                </button>
              </>
            )}
          </div>
          <div className="card flex flex-row-reverse items-center justify-end">
            <p className="pr-5 text-sm text-ink-soft">Know someone who'd fit?</p>
            <ShareButton kind="audition" id={post._id} title={post.title} />
          </div>
          <div className="card-pad">
            <p className="text-xs text-ink-muted">Posted by</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="avatar h-10 w-10 text-sm">{post.author.fullName.charAt(0)}</span>
              <div className="flex min-w-0 items-center gap-1.5">
                <Link className="link truncate" to={`/public/talents/${post.author._id}`}>
                  {post.author.fullName}
                </Link>
                <VerifiedBadge verification={post.author.verification} />
              </div>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="page">{content}</main>
    </>
  );
}

export default PublicAuditionPage;
