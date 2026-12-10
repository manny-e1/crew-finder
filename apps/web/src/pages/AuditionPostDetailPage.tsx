import { QueryClient, useQuery } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { Link, LoaderFunctionArgs, useLoaderData, useParams } from 'react-router-dom';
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
    <div
      className={`${
        currentUser?.id === auditionPost?.author?._id
          ? 'max-w-5xl'
          : 'max-w-7xl'
      } mx-auto mt-10`}
    >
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

      <div>
        <AuditionPost
          key={auditionPost?._id}
          auditionPost={auditionPost}
          currentUser={currentUser}
        />
      </div>
      {currentUser?.id === auditionPost.author._id && (
        <>
          <div className="mt-4 flex justify-end">
            <Link
              className="rounded-full bg-black px-5 py-2 text-sm text-white"
              to={`/auditions/${auditionPost._id}/pipeline`}
            >
              Open pipeline board
            </Link>
          </div>
          <ApplicationList auditionPostId={auditionPost._id} />
        </>
      )}
    </div>
  );
}

export default AuditionPostDetailPage;
