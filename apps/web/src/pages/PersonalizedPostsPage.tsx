import { QueryClient, useQuery } from '@tanstack/react-query';
import { useLoaderData } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getPersonalizedAuditionPosts,
  IAuditionPost,
} from '../services/auditionPostService';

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
  const { data, isLoading, error } = useQuery<IAuditionPost[], Error>({
    ...personalizedAuditionPostQuery(),
    initialData: loaderData.posts,
    enabled: !loaderData.error,
  });

  if (loaderData.error) {
    return <p className="py-8 text-center text-red-600">{loaderData.error}</p>;
  }
  if (isLoading)
    return <p className="py-8 text-center">Loading auditions...</p>;
  if (error)
    return <p className="py-8 text-center text-red-600">{error.message}</p>;
  if (!data?.length) {
    return (
      <p className="py-8 text-center">
        No personalized auditions match your profile yet.
      </p>
    );
  }

  return (
    <div className="py-2 px-3">
      {data?.map((auditionPost) => (
        <PostCard key={auditionPost._id} auditionPost={auditionPost} />
      ))}
    </div>
  );
}

export default PersonalizedPostsPage;
