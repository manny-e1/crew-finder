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
    <nav aria-label="Audition result pages" className="flex justify-center gap-4 py-6">
      <button
        className="rounded border px-3 py-1 disabled:opacity-40"
        disabled={page <= 1}
        onClick={() => changePage(page - 1)}
        type="button"
      >
        Previous
      </button>
      <span className="py-1 text-sm text-gray-600">
        Page {page} of {pageCount}
      </span>
      <button
        className="rounded border px-3 py-1 disabled:opacity-40"
        disabled={page >= pageCount}
        onClick={() => changePage(page + 1)}
        type="button"
      >
        Next
      </button>
    </nav>
  );
}

export default ResultsPagination;
