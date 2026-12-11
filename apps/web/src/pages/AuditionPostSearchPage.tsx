import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import {
  getAuditionPosts,
  IAuditionPostPage,
} from '../services/auditionPostService';
import ResultsPagination from '../components/ResultsPagination';
import Loader from '../components/Loader';

function AuditionPostSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const sort = searchParams.get('sort') ?? 'newest';
  const searchTerm = searchParams.get('search') ?? '';

  const {
    isPending,
    data: auditionPosts,
    error,
  } = useQuery({
    queryKey: ['searchAudition', query],
    queryFn: () => getAuditionPosts(query ? `?${query}` : '')
  });

  const renderResults = () => {
    if (isPending) return <Loader />;
    if (error)
      return (
        <p className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {(error as import('axios').AxiosError<any>).response?.data['message']}
        </p>
      );
    if (!auditionPosts || auditionPosts.items.length === 0) {
      return (
        <div className="empty">
          <p className="font-medium text-ink">No roles match this search</p>
          <p className="mt-1">Try a different keyword or check the spelling.</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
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
  };

  return (
    <div className="page">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="page-title">Role search</h1>
            <p className="page-subtitle">
              {searchTerm ? (
                <>
                  Results for <span className="font-medium text-ink">“{searchTerm}”</span>
                  {auditionPosts && ` · ${auditionPosts.total} found`}
                </>
              ) : (
                'Browse casting calls and crew jobs.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="shrink-0 text-sm text-ink-soft" htmlFor="search-sort">
              Sort by
            </label>
            <select
              className="input w-auto py-2"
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
        </div>
        {renderResults()}
      </div>
    </div>
  );
}

export default AuditionPostSearchPage;
