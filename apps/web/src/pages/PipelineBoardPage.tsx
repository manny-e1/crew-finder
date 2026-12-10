import { useQuery } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useEffect } from 'react';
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

  if (isPostPending) return <p className="mt-10 text-center">Loading board…</p>;
  if (postError) return <p className="mt-10 text-center text-red-600">{postError.message}</p>;
  if (!isOwner) return null;

  return (
    <main className="mx-auto mt-8 max-w-7xl px-4">
      {display === 'flex' && application && (
        <ApplicationDetail applicationId={application._id} auditionPostId={auditionPost._id} />
      )}
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{auditionPost.title}</h1>
          <p className="text-sm text-gray-600">
            Drag a card to another column, or use its “Move to” list.
          </p>
        </div>
        <Link className="text-sm text-indigo-700 hover:underline" to={`/auditions/${auditionPost._id}`}>
          Back to audition
        </Link>
      </div>
      {isApplicationsPending ? (
        <p className="text-center">Loading applications…</p>
      ) : applicationsError ? (
        <p className="text-center text-red-600">{applicationsError.message}</p>
      ) : (
        <PipelineBoard applications={applications ?? []} auditionPostId={auditionPost._id} />
      )}
    </main>
  );
}

export default PipelineBoardPage;
