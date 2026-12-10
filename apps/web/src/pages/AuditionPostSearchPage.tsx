import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getAuditionPosts,
  IAuditionPostPage,
} from '../services/auditionPostService';
import ResultsPagination from '../components/ResultsPagination';

function AuditionPostSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const sort = searchParams.get('sort') ?? 'newest';

  const {
    isPending,
    data: auditionPosts,
    error,
  } = useQuery({
    queryKey: ['searchAudition', query],
    queryFn: () => getAuditionPosts(query ? `?${query}` : '')
  });

  if (isPending) return <p className="flex justify-center">Loading...</p>;
  if (error)
    return (
      <p className="flex justify-center">{(error as import('axios').AxiosError<any>).response?.data['message']}</p>
    );
  if (!auditionPosts || auditionPosts.items.length === 0) {
    return <p className="py-8 text-center">No auditions match this search.</p>;
  }

  return (
    <div className="mx-auto mt-5 max-w-5xl bg-white ">
      <div className="mb-4 flex items-center justify-end gap-2 px-4">
        <label className="text-sm text-gray-600" htmlFor="search-sort">
          Sort by
        </label>
        <select
          className="rounded border-gray-300 text-sm"
          id="search-sort"
          onChange={(event) => {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('sort', event.target.value);
            nextParams.delete('page');
            setSearchParams(nextParams);
          }}
          value={sort}
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="applications">Most applications</option>
        </select>
      </div>
      {auditionPosts.items.map((auditionPost) => (
        <PostCard
          key={auditionPost._id}
          auditionPost={auditionPost}
          fromSearch={true}
        />
      ))}
      <ResultsPagination
        page={auditionPosts.page}
        pageCount={auditionPosts.pageCount}
      />
    </div>
  );
}

export default AuditionPostSearchPage;
