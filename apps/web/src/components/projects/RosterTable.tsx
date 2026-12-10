import type { RosterMemberDto } from '@crew-finder/contracts';
import { Link } from 'react-router-dom';

function RosterTable({
  title,
  members,
  onRemove,
  removingId,
}: {
  title: string;
  members: RosterMemberDto[];
  onRemove: (memberId: string) => void;
  removingId?: string;
}) {
  return (
    <section>
      <h3 className="mb-2 text-base font-medium">{title}</h3>
      {members.length === 0 ? (
        <p className="text-sm text-gray-500">Nobody yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-gray-500">
            <tr>
              <th className="py-1 pr-2 font-normal">Name</th>
              <th className="py-1 pr-2 font-normal">Role</th>
              <th className="py-1 pr-2 font-normal">Source</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member._id} className="border-t">
                <td className="py-2 pr-2">
                  {member.user ? (
                    <Link className="text-indigo-700 hover:underline" to={`/profile/${member.user._id}`}>
                      {member.name}
                    </Link>
                  ) : (
                    member.name
                  )}
                </td>
                <td className="py-2 pr-2">{member.roleTitle}</td>
                <td className="py-2 pr-2 text-gray-600">
                  {member.source === 'booked' ? (
                    <>
                      Booked
                      {member.bookedAt ? ` ${new Date(member.bookedAt).toLocaleDateString()}` : ''}
                    </>
                  ) : (
                    'Added manually'
                  )}
                </td>
                <td className="py-2 text-right">
                  {member.source === 'manual' && (
                    <button
                      className="text-red-600 hover:underline disabled:opacity-50"
                      disabled={removingId === member._id}
                      onClick={() => onRemove(member._id)}
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default RosterTable;
