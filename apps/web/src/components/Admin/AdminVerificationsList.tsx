import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { GrantableBadge } from '@crew-finder/contracts';
import {
  getVerificationRequests,
  reviewVerificationRequest,
  revokeBadge,
} from '../../services/verificationService';
import VerifiedBadge from '../trust/VerifiedBadge';

function AdminVerificationsList() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [badges, setBadges] = useState<Record<string, GrantableBadge>>({});
  const { data: requests = [], isPending, error } = useQuery({
    queryKey: ['adminVerifications'],
    queryFn: () => getVerificationRequests(),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['adminVerifications'] });
  const reviewMutation = useMutation({ mutationFn: reviewVerificationRequest, onSuccess: refresh });
  const revokeMutation = useMutation({ mutationFn: revokeBadge, onSuccess: refresh });

  if (isPending) return <p className="p-4">Loading verification requests…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load verification requests.</p>;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Verification requests</h2>
      {!requests.length && (
        <p className="rounded bg-white p-5 text-gray-600">There are no requests to review.</p>
      )}
      {requests.map((request) => {
        const note = (notes[request._id] || '').trim();
        const badge = badges[request._id] || 'VERIFIED';
        return (
          <article className="max-w-4xl space-y-3 rounded border bg-white p-5" key={request._id}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="flex items-center gap-1 font-medium">
                  {request.user?.fullName || 'Unknown user'}
                  <VerifiedBadge verification={request.user?.verification} />
                </p>
                <p className="text-sm text-gray-600">{request.user?.talent || request.user?.role}</p>
              </div>
              <p className="text-sm text-gray-500">{new Date(request.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="whitespace-pre-wrap rounded bg-gray-50 p-3 text-sm">{request.note}</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {request.links.map((link) => (
                <li key={link}>
                  <a className="text-blue-700 underline" href={link} rel="noreferrer noopener" target="_blank">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
            {request.status === 'pending' ? (
              <div className="space-y-2">
                <label className="block text-sm font-medium" htmlFor={`verification-${request._id}`}>
                  Review note
                </label>
                <textarea
                  className="w-full rounded border-gray-300 text-sm"
                  id={`verification-${request._id}`}
                  maxLength={1000}
                  onChange={(event) => setNotes({ ...notes, [request._id]: event.target.value })}
                  rows={3}
                  value={notes[request._id] || ''}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Badge to grant"
                    className="rounded border-gray-300 text-sm"
                    onChange={(event) =>
                      setBadges({ ...badges, [request._id]: event.target.value as GrantableBadge })
                    }
                    value={badge}
                  >
                    <option value="VERIFIED">Verified</option>
                    <option value="FAMOUS">Notable</option>
                  </select>
                  <button
                    className="rounded bg-emerald-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                    disabled={note.length < 5 || reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({ requestId: request._id, decision: 'approved', badge, adminNote: note })
                    }
                    type="button"
                  >
                    Approve
                  </button>
                  <button
                    className="rounded border px-3 py-2 text-sm disabled:opacity-50"
                    disabled={note.length < 5 || reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({ requestId: request._id, decision: 'rejected', adminNote: note })
                    }
                    type="button"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded bg-gray-50 p-3 text-sm">
                <p className="font-medium">
                  {request.status === 'approved' ? `Approved · ${request.badge}` : 'Rejected'}
                </p>
                <p>{request.adminNote}</p>
                {request.reviewedAt && (
                  <p className="mt-1 text-gray-500">
                    Reviewed on {new Date(request.reviewedAt).toLocaleDateString()}
                  </p>
                )}
                {request.status === 'approved' && request.user?.verification && (
                  <button
                    className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
                    disabled={revokeMutation.isPending}
                    onClick={() => {
                      if (window.confirm('Remove this badge from the user?')) {
                        revokeMutation.mutate(request.user._id);
                      }
                    }}
                    type="button"
                  >
                    Revoke badge
                  </button>
                )}
              </div>
            )}
            {reviewMutation.error && reviewMutation.variables?.requestId === request._id && (
              <p className="text-sm text-red-600">Could not save this review.</p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default AdminVerificationsList;
