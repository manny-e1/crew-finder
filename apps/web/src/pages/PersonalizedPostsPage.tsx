import { QueryClient, useQuery } from '@tanstack/react-query';
import { useLoaderData } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getPersonalizedAuditionPosts,
  IAuditionPost,
} from '../services/auditionPostService';
import Loader from '../components/Loader';

const personalizedAuditionPostQuery = () => ({
  queryKey: ['auditionPost'],

  queryFn: getPersonalizedAuditionPosts,
});

export const loader =
  (queryClient: QueryClient) =>
  async () => {
    const query = personalizedAuditionPostQuery();

    try {
      return {
        error: undefined,
        posts:
          queryClient.getQueryData<IAuditionPost[]>(query.queryKey) ??
          (await queryClient.fetchQuery<IAuditionPost[], Error>(query)),
      };
    } catch (error) {
      return {
        posts: undefined,
        error:
          error instanceof Error
            ? error.message
            : 'Could not load personalized auditions.',
      };
    }
  };

function PersonalizedPostsPage() {
  const loaderData = useLoaderData() as Awaited<
    ReturnType<ReturnType<typeof loader>>
  >;
  const { data, isPending, error } = useQuery<IAuditionPost[], Error>({
    ...personalizedAuditionPostQuery(),
    initialData: loaderData.posts,
    enabled: !loaderData.error,
  });

  if (loaderData.error) {
    return <p className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loaderData.error}</p>;
  }
  if (isPending) return <Loader />;
  if (error)
    return <p className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error.message}</p>;
  if (!data?.length) {
    return (
      <div className="empty">
        <p className="font-medium text-ink">Nothing for you just yet</p>
        <p className="mt-1">
          No roles match your profile yet. Add more talents to your profile to see better matches.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data?.map((auditionPost) => (
        <PostCard key={auditionPost._id} auditionPost={auditionPost} />
      ))}
    </div>
  );
}

export default PersonalizedPostsPage;
