import { QueryClient, useQuery } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { LoaderFunctionArgs, useLoaderData, useParams } from 'react-router-dom';
import { applicationVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import ApplicationDetail from '../components/ApplicationDetail';
import ApplicationList from '../components/ApplicationList';
import AuditionPost from '../components/AuditionPost';
import {
  getAuditionPostById,
  IAuditionPost,
} from '../services/auditionPostService';

const auditionPostDetailQuery = (id: string) => ({
  queryKey: ['auditionPost', 'detail', id],

  queryFn: async () => getAuditionPostById(id),
});

export const loader =
  (queryClient: QueryClient) =>
  async ({ params }: LoaderFunctionArgs) => {
    const query = auditionPostDetailQuery(params.id!);

    return (
      queryClient.getQueryData<IAuditionPost>(query.queryKey) ??
      (await queryClient.fetchQuery<IAuditionPost, Error>(query))
    );
  };

function AuditionPostDetailPage() {
  const { id } = useParams();
  const [currentUser] = useAtom(currentUserAtom);
  const [{ display, application }] = useAtom(applicationVisibilityAtom);
  const initialData = useLoaderData() as Awaited<
    ReturnType<ReturnType<typeof loader>>
  >;
  const { error, data: auditionPost } = useQuery<IAuditionPost, Error>({
    ...auditionPostDetailQuery(id!),
    initialData,
  });

  if (error && error.message === 'Not Authenticated') {
    localStorage && localStorage.removeItem('currentUser');
  }
  if (error && error.message !== 'Not Authenticated') {
    <p>{error.message}</p>;
  }

  return (
    <div className="page">
      {display === 'flex' && (
        <div
          className={
            'items-center justify-center bg-transparent ' +
            display +
            ' absolute inset-x-0 inset-y-0 '
          }
        >
          <ApplicationDetail
            applicationId={application?._id!}
            auditionPostId={auditionPost._id}
          />
        </div>
      )}

      <AuditionPost
        key={auditionPost?._id}
        auditionPost={auditionPost}
        currentUser={currentUser}
      />
      {currentUser?.id === auditionPost.author._id && (
        <section className="mt-10">
          <div className="mb-4">
            <h2 className="section-title">Applications</h2>
            <p className="page-subtitle">Review who applied and open any application for details.</p>
          </div>
          <ApplicationList auditionPostId={auditionPost._id} />
        </section>
      )}
    </div>
  );
}

export default AuditionPostDetailPage;
