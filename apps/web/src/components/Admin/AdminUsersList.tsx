import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteUser, getAllUsers } from '../../services/userService';
import { capitalizeFirstLetter } from '../../util/firstLetterCapitalizer';

function AdminUsersList() {
  const queryClient = useQueryClient();
  const { data: allUsers = [], isPending, error } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: getAllUsers
  });
  const deleteMutation = useMutation({ mutationFn: deleteUser, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminUsers'] }) });

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading users…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load users.</p>;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="page-title">Users</h2>
        <p className="page-subtitle">Everyone with an account on Crew Finder.</p>
      </div>
      {deleteMutation.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Could not delete the user.</p>
      )}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Full name</th>
              <th className="hidden xl:table-cell">Username</th>
              <th>Email</th>
              <th className="hidden xl:table-cell">Phone number</th>
              <th>Role</th>
              <th>Talent</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {allUsers.map((user) => (
              <tr key={user._id} className="hover:bg-canvas/60">
                <td className="font-medium whitespace-nowrap">{user?.fullName}</td>
                <td className="hidden xl:table-cell"><span className="text-ink-soft">{user?.username}</span></td>
                <td><span className="text-ink-soft">{user?.email}</span></td>
                <td className="hidden whitespace-nowrap xl:table-cell"><span className="text-ink-soft">{user?.phoneNumber}</span></td>
                <td>
                  <span className="badge-neutral">{capitalizeFirstLetter((user?.role || '').replace(/_/g, ' '))}</span>
                </td>
                <td><span className="text-ink-soft">{capitalizeFirstLetter(user?.talent || '')}</span></td>
                <td className="text-right">
                  <button
                    className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(user._id)}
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

export default AdminUsersList;
