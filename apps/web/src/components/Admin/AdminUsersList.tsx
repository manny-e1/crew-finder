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

  if (isPending) return <p className="p-4">Loading users…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load users.</p>;

  return (
    <div>
      <table>
        <thead className="bg-green-200 w-full">
          <tr>
            <th className="border-r px-3 py-2">fullName</th>
            <th className="border-r px-3 py-2">Username</th>
            <th className="border-r px-3 py-2">Email</th>
            <th className="border-r px-3 py-2">Phone Number</th>
            <th className="border-r px-3 py-2">Role</th>
            <th className="border-r px-3 py-2">Talent</th>
            <th className="border-r px-3 py-2">Delete</th>
          </tr>
        </thead>
        <tbody className="bg-yellow-100">
          {allUsers.map((user) => (
            <tr key={user._id}>
              <td className="border-r px-3 py-1 text-size-sm">
                {user?.fullName}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {user?.username}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">{user?.email}</td>
              <td className="border-r px-3 py-1 text-size-sm">
                {user?.phoneNumber}
              </td>
              <td className="border-r px-3 py-1 text-size-sm">
                {capitalizeFirstLetter(user?.role)}
              </td>
              <td className="border-r px-3 py-1">
                {capitalizeFirstLetter(user?.talent || '')}
              </td>
              <td className="border-r px-3 py-1">
                <button
                  className="text-red-500 py-1 px-5"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(user._id)}
                >
                  delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {deleteMutation.error && <p className="p-3 text-red-600">Could not delete the user.</p>}
    </div>
  );
}

export default AdminUsersList;
