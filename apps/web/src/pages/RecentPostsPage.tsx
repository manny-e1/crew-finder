import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getAuditionPosts,
  IAuditionPostPage,
} from '../services/auditionPostService';
import ResultsPagination from '../components/ResultsPagination';

function RecentPostsPage() {
  const [searchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const query = queryString ? `?${queryString}` : '';

  const { isLoading, error, data } = useQuery<IAuditionPostPage, Error>(
    ['auditionPosts', query],
    () => getAuditionPosts(query),
    { refetchOnWindowFocus: false }
  );

  if (isLoading) return <p className="py-8 text-center">Loading auditions...</p>;
  if (error) return <p className="py-8 text-center">{error.message}</p>;
  if (!data || data.items.length === 0) {
    return <p className="py-8 text-center">No auditions match these filters.</p>;
  }

  return (
    <div className="py-2 px-3">
      {data.items.map((auditionPost) => (
        <PostCard key={auditionPost._id} auditionPost={auditionPost} />
      ))}
      <ResultsPagination page={data.page} pageCount={data.pageCount} />
    </div>
  );
}

export default RecentPostsPage;
