import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteApplication, getAllApplications } from '../../services/applicationService';
import { statusLabel } from '../pipeline/pipeline';

function AdminApplicationsList() {
  const queryClient = useQueryClient();
  const { data: applications = [], isPending, error } = useQuery({
    queryKey: ['adminApplications'],
    queryFn: getAllApplications
  });
  const deleteMutation = useMutation({ mutationFn: deleteApplication, onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['adminApplications'] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['auditionPost'] }),
        queryClient.invalidateQueries({ queryKey: ['searchAudition'] }),
        queryClient.invalidateQueries({ queryKey: ['auditionPosts'] }),
      ]);
    } });

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading applications…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load applications.</p>;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="page-title">Applications</h2>
        <p className="page-subtitle">All applications across audition posts.</p>
      </div>
      {deleteMutation.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Could not delete the application.</p>
      )}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>ID</th>
              <th>Applicant</th>
              <th>Audition</th>
              <th>Audition author</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application._id} className="hover:bg-canvas/60">
                <td><span className="font-mono text-xs text-ink-muted">{application?._id}</span></td>
                <td className="font-medium whitespace-nowrap">{application?.applicantId?.fullName}</td>
                <td>{application?.auditionPostId?.title}</td>
                <td><span className="text-ink-soft">{application?.auditionPostId?.author?.fullName}</span></td>
                <td>
                  <span className="badge-neutral">{statusLabel(application?.applicationStatus)}</span>
                </td>
                <td className="text-right">
                  <button
                    className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(application._id)}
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

export default AdminApplicationsList;
