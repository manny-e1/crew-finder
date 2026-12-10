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

  if (isPending) return <p className="p-4">Loading flagged posts…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load flagged posts.</p>;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Flagged posts</h2>
        <button
          className="rounded border px-3 py-2 text-sm disabled:opacity-50"
          disabled={rescanMutation.isPending}
          onClick={() => rescanMutation.mutate()}
          type="button"
        >
          Rescan all posts
        </button>
      </div>
      {rescanMutation.data && (
        <p className="text-sm text-gray-600">
          Scanned {rescanMutation.data.scanned} posts, {rescanMutation.data.flagged} flagged.
        </p>
      )}
      {!flags.length && <p className="rounded bg-white p-5 text-gray-600">No posts are waiting for review.</p>}
      {flags.map((flag) => {
        const note = (notes[flag._id] || '').trim();
        const busy = note.length < 5 || reviewMutation.isPending;
        return (
          <article className="max-w-4xl space-y-3 rounded border bg-white p-5" key={flag._id}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-medium">{flag.auditionPost?.title}</p>
                <p className="text-sm text-gray-600">Posted by {flag.author?.fullName || 'Unknown user'}</p>
              </div>
              <p className="text-sm text-gray-500">{new Date(flag.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="line-clamp-4 whitespace-pre-wrap rounded bg-gray-50 p-3 text-sm">
              {flag.auditionPost?.text}
            </p>
            <ul className="space-y-1 text-sm">
              {flag.signals.map((signal) => (
                <li key={signal.code}>
                  <span
                    className={`mr-2 rounded px-2 py-0.5 text-xs ${
                      signal.severity === 'high' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {signal.code === 'UPFRONT_FEE' ? 'Asks for money' : 'Off-platform contact'}
                  </span>
                  “{signal.excerpt}”
                </li>
              ))}
            </ul>
            <label className="block text-sm font-medium" htmlFor={`flag-${flag._id}`}>
              Review note
            </label>
            <textarea
              className="w-full rounded border-gray-300 text-sm"
              id={`flag-${flag._id}`}
              maxLength={1000}
              onChange={(event) => setNotes({ ...notes, [flag._id]: event.target.value })}
              rows={3}
              value={notes[flag._id] || ''}
            />
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded border px-3 py-2 text-sm disabled:opacity-50"
                disabled={busy}
                onClick={() =>
                  reviewMutation.mutate({ flagId: flag._id, decision: 'dismissed', action: 'none', adminNote: note })
                }
                type="button"
              >
                Dismiss
              </button>
              <button
                className="rounded bg-amber-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                disabled={busy}
                onClick={() =>
                  reviewMutation.mutate({ flagId: flag._id, decision: 'actioned', action: 'close_post', adminNote: note })
                }
                type="button"
              >
                Close applications
              </button>
              <button
                className="rounded bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50"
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
              <p className="text-sm text-red-600">Could not save this review.</p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default AdminFlaggedPostsList;
