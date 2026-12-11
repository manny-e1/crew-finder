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
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="section-title">{title}</h3>
        <span className="badge-neutral">{members.length}</span>
      </div>
      {members.length === 0 ? (
        <p className="empty py-8">Nobody yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Source</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id} className="last:[&>td]:border-b-0">
                  <td className="font-medium">
                    {member.user ? (
                      <Link className="link" to={`/profile/${member.user._id}`}>
                        {member.name}
                      </Link>
                    ) : (
                      member.name
                    )}
                  </td>
                  <td>{member.roleTitle}</td>
                  <td>
                    {member.source === 'booked' ? (
                      <span className="badge-brand">
                        Booked
                        {member.bookedAt ? ` ${new Date(member.bookedAt).toLocaleDateString()}` : ''}
                      </span>
                    ) : (
                      <span className="badge-neutral">Added manually</span>
                    )}
                  </td>
                  <td className="text-right">
                    {member.source === 'manual' && (
                      <button
                        className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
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
        </div>
      )}
    </section>
  );
}

export default RosterTable;
