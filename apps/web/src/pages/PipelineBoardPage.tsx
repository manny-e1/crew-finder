import { useQuery } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useEffect } from 'react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import ApplicationDetail from '../components/ApplicationDetail';
import PipelineBoard from '../components/pipeline/PipelineBoard';
import { getApplicationsForAuditionPosts } from '../services/applicationService';
import { getAuditionPostById } from '../services/auditionPostService';

function PipelineBoardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentUser] = useAtom(currentUserAtom);
  const [{ display, application }, setApplicationVisibility] = useAtom(applicationVisibilityAtom);

  const {
    data: auditionPost,
    isPending: isPostPending,
    error: postError,
  } = useQuery({
    queryKey: ['auditionPost', 'detail', id],
    queryFn: () => getAuditionPostById(id!),
    enabled: id !== undefined,
  });
  const isOwner = !!auditionPost && auditionPost.author?._id === currentUser?.id;

  const {
    data: applications,
    isPending: isApplicationsPending,
    error: applicationsError,
  } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => getApplicationsForAuditionPosts(id!),
    enabled: isOwner,
  });

  useEffect(() => {
    setApplicationVisibility({ display: 'hidden' });
  }, [setApplicationVisibility]);

  useEffect(() => {
    if (auditionPost && !isOwner) navigate(`/auditions/${id}`, { replace: true });
  }, [auditionPost, isOwner, id, navigate]);

  if (isPostPending) return <p className="page text-center text-sm text-ink-soft">Loading board…</p>;
  if (postError) return <p className="page text-center text-sm text-red-600">{postError.message}</p>;
  if (!isOwner) return null;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      {display === 'flex' && application && (
        <ApplicationDetail applicationId={application._id} auditionPostId={auditionPost._id} />
      )}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-600">Pipeline</p>
          <h1 className="page-title mt-1 break-words">{auditionPost.title}</h1>
          <p className="page-subtitle">Drag a card to another column, or use its “Move to” list.</p>
        </div>
        <Link className="btn-secondary btn-sm self-start sm:self-auto" to={`/auditions/${auditionPost._id}`}>
          <ArrowLeftIcon className="h-4 w-4" />
          Back to audition
        </Link>
      </div>
      {isApplicationsPending ? (
        <p className="py-12 text-center text-sm text-ink-soft">Loading applications…</p>
      ) : applicationsError ? (
        <p className="py-12 text-center text-sm text-red-600">{applicationsError.message}</p>
      ) : (
        <PipelineBoard applications={applications ?? []} auditionPostId={auditionPost._id} />
      )}
    </main>
  );
}

export default PipelineBoardPage;
