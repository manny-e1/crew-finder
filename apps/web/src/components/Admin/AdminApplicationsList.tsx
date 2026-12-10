import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteApplication, getAllApplications } from '../../services/applicationService';
import { capitalizeFirstLetter } from '../../util/firstLetterCapitalizer';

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

  if (isPending) return <p className="p-4">Loading applications…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load applications.</p>;

  return (
    <div>
      <table>
        <thead className="bg-green-200 w-full">
          <tr className=" ">
            <th className="border-r px-3 py-2">id</th>
            <th className="border-r px-3 py-2">applicant</th>
            <th className="border-r px-3 py-2">audition title</th>
            <th className="border-r px-3 py-2">audition author</th>
            <th className="border-r px-3 py-2">status</th>
            <th className="border-r px-3 py-2">delete</th>
          </tr>
        </thead>
        <tbody className="bg-yellow-100">
          {applications.map((application) => (
            <tr key={application._id}>
              <td className="border-r px-3 py-1 text-size-sm">
                {application?._id}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {application?.applicantId?.fullName}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {application?.auditionPostId?.title}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {application?.auditionPostId?.author?.fullName}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {capitalizeFirstLetter(application?.applicationStatus)}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                <button
                  className="text-red-500 py-1 text-size-sm px-5"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(application._id)}
                >
                  delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {deleteMutation.error && <p className="p-3 text-red-600">Could not delete the application.</p>}
    </div>
  );
}

export default AdminApplicationsList;
