import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteAuditionPost, getAuditionPosts } from '../../services/auditionPostService';

function AdminPostsList() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({
    queryKey: ['adminPosts'],
    queryFn: () => getAuditionPosts()
  });
  const deleteMutation = useMutation({ mutationFn: deleteAuditionPost, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminPosts'] }) });
  const auditionPosts = data?.items ?? [];

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading audition posts…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load audition posts.</p>;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="page-title">Posts</h2>
        <p className="page-subtitle">Every audition post on the platform.</p>
      </div>
      {deleteMutation.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Could not delete the audition post.</p>
      )}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Applications</th>
              <th>Author</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {auditionPosts.map((auditionPost) => (
              <tr key={auditionPost._id} className="hover:bg-canvas/60">
                <td><span className="font-mono text-xs text-ink-muted">{auditionPost?._id}</span></td>
                <td className="font-medium">{auditionPost?.title}</td>
                <td>{auditionPost?.applicationCount}</td>
                <td><span className="text-ink-soft">{auditionPost?.author?.fullName}</span></td>
                <td className="text-right">
                  <button
                    className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(auditionPost._id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminPostsList;
