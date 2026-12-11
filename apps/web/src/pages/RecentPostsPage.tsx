import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getAuditionPosts,
  IAuditionPostPage,
} from '../services/auditionPostService';
import ResultsPagination from '../components/ResultsPagination';
import Loader from '../components/Loader';

function RecentPostsPage() {
  const [searchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const query = queryString ? `?${queryString}` : '';

  const { isPending, error, data } = useQuery({
    queryKey: ['auditionPosts', query],
    queryFn: () => getAuditionPosts(query),
    refetchOnWindowFocus: false
  });

  if (isPending) return <Loader />;
  if (error)
    return (
      <p className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error.message}
      </p>
    );
  if (!data || data.items.length === 0) {
    return (
      <div className="empty">
        <p className="font-medium text-ink">No roles match these filters</p>
        <p className="mt-1">Try widening your filters or clearing them.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.items.map((auditionPost) => (
        <PostCard key={auditionPost._id} auditionPost={auditionPost} />
      ))}
      <ResultsPagination page={data.page} pageCount={data.pageCount} />
    </div>
  );
}

export default RecentPostsPage;
