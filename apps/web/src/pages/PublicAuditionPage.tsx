import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import CategoryButton from '../components/CategoryButton';
import Header from '../components/Header';
import ShareButton from '../components/sharing/ShareButton';
import VerifiedBadge from '../components/trust/VerifiedBadge';
import { getPublicAuditionPost } from '../services/publicService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between sm:justify-start sm:space-x-2">
      <p className="text-sm font-light sm:text-base">{label}:</p>
      <p className="text-sm sm:text-base">{value}</p>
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
    content = <p className="p-5 text-center">Loading…</p>;
  } else if (error || !post) {
    const notFound = (error as AxiosError | null)?.response?.status === 404;
    content = (
      <p className="p-5 text-center">
        {notFound ? 'This audition is no longer available.' : 'Could not load this audition. Please try again.'}
      </p>
    );
  } else {
    content = (
      <article className="rounded-xl border bg-white py-5">
        <div className="border-b p-5">
          {post.project && <p className="text-sm font-light">Project: {post.project.title}</p>}
          <h1 className="text-xl">{post.title}</h1>
        </div>
        <div className="border-b p-5">
          <div className="flex flex-wrap">
            {post.talents.map((talent) => (
              <CategoryButton key={talent} text={talent} />
            ))}
          </div>
          <p className="text-sm font-light">
            Posted {new Date(post.createdAt).toLocaleDateString()}
          </p>
        </div>
        <p className="whitespace-pre-line border-b p-5 text-sm font-light sm:text-base">
          {post.text}
        </p>
        <div className="space-y-2 border-b p-5">
          <h2 className="mb-2 text-sm font-medium sm:text-base">Preferred qualifications</h2>
          <Detail label="Gender" value={capitalizeFirstLetter(post.gender.join(', '))} />
          <Detail label="Region" value={post.region} />
          <Detail label="Language" value={capitalizeFirstLetter(post.languages.join(', '))} />
          <Detail label="Age" value={`${post.ageRange.min}-${post.ageRange.max}`} />
          <Detail label="Applications" value={String(post.applicationCount)} />
        </div>
        <div className="flex items-center space-x-2 border-b p-5 text-sm sm:text-base">
          <span className="font-light">Posted by</span>
          <Link className="text-blue-500" to={`/public/talents/${post.author._id}`}>
            {post.author.fullName}
          </Link>
          <VerifiedBadge verification={post.author.verification} />
        </div>
        <ShareButton kind="audition" id={post._id} title={post.title} />
        <div className="p-5">
          {post.isAcceptingApplication ? (
            <Link
              className="block w-full rounded-full bg-black py-2 text-center text-lg text-white sm:w-64"
              to={`/auditions/${post._id}/apply`}
            >
              Apply
            </Link>
          ) : (
            <button
              className="w-full rounded-full bg-gray-200 py-2 text-center text-lg text-gray-500 sm:w-64"
              disabled
              type="button"
            >
              Applications closed
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <>
      <Header />
      <main className="mx-auto mt-5 max-w-3xl px-2 pb-10">{content}</main>
    </>
  );
}

export default PublicAuditionPage;
