import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { useSearchParams } from 'react-router-dom';

function ResultsPagination({
  page,
  pageCount,
}: {
  page: number;
  pageCount: number;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  if (pageCount <= 1) return null;

  const changePage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  };

  return (
    <nav
      aria-label="Audition result pages"
      className="flex items-center justify-between gap-4 pt-4"
    >
      <button
        className="btn-secondary btn-sm"
        disabled={page <= 1}
        onClick={() => changePage(page - 1)}
        type="button"
      >
        <ChevronLeftIcon aria-hidden="true" className="h-4 w-4" />
        Previous
      </button>
      <span className="text-sm text-ink-muted">
        Page {page} of {pageCount}
      </span>
      <button
        className="btn-secondary btn-sm"
        disabled={page >= pageCount}
        onClick={() => changePage(page + 1)}
        type="button"
      >
        Next
        <ChevronRightIcon aria-hidden="true" className="h-4 w-4" />
      </button>
    </nav>
  );
}

export default ResultsPagination;
