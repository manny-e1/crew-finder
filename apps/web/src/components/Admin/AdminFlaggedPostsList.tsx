import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getFlags, rescanFlags, reviewFlag } from '../../services/flagService';

function AdminFlaggedPostsList() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data: flags = [], isPending, error } = useQuery({
    queryKey: ['adminFlags'],
    queryFn: () => getFlags('open'),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['adminFlags'] });
  const reviewMutation = useMutation({ mutationFn: reviewFlag, onSuccess: refresh });
  const rescanMutation = useMutation({ mutationFn: rescanFlags, onSuccess: refresh });

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading flagged posts…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load flagged posts.</p>;

  return (
    <section className="space-y-6">
      <div className="flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="page-title">Flagged posts</h2>
          <p className="page-subtitle">Posts our scanner thinks may be scams. Add a note before you act.</p>
        </div>
        <button
          className="btn-secondary btn-sm"
          disabled={rescanMutation.isPending}
          onClick={() => rescanMutation.mutate()}
          type="button"
        >
          Rescan all posts
        </button>
      </div>
      {rescanMutation.data && (
        <p className="text-sm text-ink-soft">
          Scanned {rescanMutation.data.scanned} posts, {rescanMutation.data.flagged} flagged.
        </p>
      )}
      {!flags.length && <p className="empty max-w-4xl">No posts are waiting for review.</p>}
      {flags.map((flag) => {
        const note = (notes[flag._id] || '').trim();
        const busy = note.length < 5 || reviewMutation.isPending;
        return (
          <article className="card-pad max-w-4xl space-y-4" key={flag._id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{flag.auditionPost?.title}</p>
                <p className="text-sm text-ink-soft">Posted by {flag.author?.fullName || 'Unknown user'}</p>
              </div>
              <p className="text-xs text-ink-muted">{new Date(flag.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="line-clamp-4 whitespace-pre-wrap rounded-xl bg-canvas p-4 text-sm text-ink">
              {flag.auditionPost?.text}
            </p>
            <ul className="space-y-2 text-sm">
              {flag.signals.map((signal) => (
                <li key={signal.code} className="flex flex-wrap items-center gap-2 text-ink-soft">
                  <span className={signal.severity === 'high' ? 'badge-danger' : 'badge-warn'}>
                    {signal.code === 'UPFRONT_FEE' ? 'Asks for money' : 'Off-platform contact'}
                  </span>
                  <span>“{signal.excerpt}”</span>
                </li>
              ))}
            </ul>
            <div>
              <label className="field-label" htmlFor={`flag-${flag._id}`}>
                Review note
              </label>
              <textarea
                className="input"
                id={`flag-${flag._id}`}
                maxLength={1000}
                onChange={(event) => setNotes({ ...notes, [flag._id]: event.target.value })}
                rows={3}
                value={notes[flag._id] || ''}
              />
              <p className="field-hint">At least 5 characters.</p>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line-soft pt-4">
              <button
                className="btn-secondary btn-sm"
                disabled={busy}
                onClick={() =>
                  reviewMutation.mutate({ flagId: flag._id, decision: 'dismissed', action: 'none', adminNote: note })
                }
                type="button"
              >
                Dismiss
              </button>
              <button
                className="btn btn-sm border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                disabled={busy}
                onClick={() =>
                  reviewMutation.mutate({ flagId: flag._id, decision: 'actioned', action: 'close_post', adminNote: note })
                }
                type="button"
              >
                Close applications
              </button>
              <button
                className="btn-danger btn-sm"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Delete this post and its applications?')) {
                    reviewMutation.mutate({
                      flagId: flag._id,
                      decision: 'actioned',
                      action: 'delete_post',
                      adminNote: note,
                    });
                  }
                }}
                type="button"
              >
                Delete post
              </button>
            </div>
            {reviewMutation.error && reviewMutation.variables?.flagId === flag._id && (
              <p className="field-error">Could not save this review.</p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default AdminFlaggedPostsList;
