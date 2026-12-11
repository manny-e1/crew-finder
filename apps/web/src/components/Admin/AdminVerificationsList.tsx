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

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading verification requests…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load verification requests.</p>;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="page-title">Verification requests</h2>
        <p className="page-subtitle">Review links and notes, then grant or decline a badge.</p>
      </div>
      {!requests.length && <p className="empty max-w-4xl">There are no requests to review.</p>}
      {requests.map((request) => {
        const note = (notes[request._id] || '').trim();
        const badge = badges[request._id] || 'VERIFIED';
        return (
          <article className="card-pad max-w-4xl space-y-4" key={request._id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1 font-semibold text-ink">
                  {request.user?.fullName || 'Unknown user'}
                  <VerifiedBadge verification={request.user?.verification} />
                </p>
                <p className="text-sm text-ink-soft">{request.user?.talent || request.user?.role}</p>
              </div>
              <p className="text-xs text-ink-muted">{new Date(request.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="whitespace-pre-wrap rounded-xl bg-canvas p-4 text-sm text-ink">{request.note}</p>
            <ul className="list-disc space-y-1 pl-5 text-sm marker:text-ink-muted">
              {request.links.map((link) => (
                <li key={link}>
                  <a className="link break-all" href={link} rel="noreferrer noopener" target="_blank">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
            {request.status === 'pending' ? (
              <div className="space-y-2">
                <label className="field-label" htmlFor={`verification-${request._id}`}>
                  Review note
                </label>
                <textarea
                  className="input"
                  id={`verification-${request._id}`}
                  maxLength={1000}
                  onChange={(event) => setNotes({ ...notes, [request._id]: event.target.value })}
                  rows={3}
                  value={notes[request._id] || ''}
                />
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <select
                    aria-label="Badge to grant"
                    className="input w-auto py-2"
                    onChange={(event) =>
                      setBadges({ ...badges, [request._id]: event.target.value as GrantableBadge })
                    }
                    value={badge}
                  >
                    <option value="VERIFIED">Verified</option>
                    <option value="FAMOUS">Notable</option>
                  </select>
                  <button
                    className="btn-primary btn-sm"
                    disabled={note.length < 5 || reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({ requestId: request._id, decision: 'approved', badge, adminNote: note })
                    }
                    type="button"
                  >
                    Approve
                  </button>
                  <button
                    className="btn-secondary btn-sm"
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
              <div className="rounded-xl bg-canvas p-4 text-sm text-ink">
                <p className="font-medium">
                  {request.status === 'approved' ? `Approved · ${request.badge}` : 'Rejected'}
                </p>
                <p>{request.adminNote}</p>
                {request.reviewedAt && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Reviewed on {new Date(request.reviewedAt).toLocaleDateString()}
                  </p>
                )}
                {request.status === 'approved' && request.user?.verification && (
                  <button
                    className="btn-secondary btn-sm mt-3"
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
              <p className="field-error">Could not save this review.</p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default AdminVerificationsList;
