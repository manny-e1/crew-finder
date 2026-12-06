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

  if (isPending) return <p className="p-4">Loading audition posts…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load audition posts.</p>;

  return (
    <div>
      <table>
        <thead className="bg-green-200 w-full">
          <tr>
            <th className="border-r px-3 py-2">id</th>
            <th className="border-r px-3 py-2">title</th>
            <th className="border-r px-3 py-2">application count</th>
            <th className="border-r px-3 py-2">author</th>
            <th className="border-r px-3 py-2">delete</th>
          </tr>
        </thead>
        <tbody className="bg-yellow-100">
          {auditionPosts.map((auditionPost) => (
            <tr key={auditionPost._id}>
              <td className="border-r px-3 py-1 text-size-sm">
                {auditionPost?._id}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {auditionPost?.title}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {auditionPost?.applicationCount}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {auditionPost?.author?.fullName}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                <button
                  className="text-red-500 py-1 text-size-sm px-5"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(auditionPost._id)}
                >
                  delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {deleteMutation.error && <p className="p-3 text-red-600">Could not delete the audition post.</p>}
    </div>
  );
}

export default AdminPostsList;
