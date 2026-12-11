import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getReports, reviewReport } from '../../services/reportService';

function AdminReportsList() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data: reports = [], isPending, error } = useQuery({
    queryKey: ['adminReports'],
    queryFn: getReports
  });
  const reviewMutation = useMutation({ mutationFn: reviewReport, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['adminReports'] }) });

  if (isPending) return <p className="py-12 text-center text-sm text-ink-soft">Loading reports…</p>;
  if (error) return <p className="py-12 text-center text-sm text-red-600">Could not load reports.</p>;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="page-title">Profile reports</h2>
        <p className="page-subtitle">Reports members have filed about other profiles.</p>
      </div>
      {!reports.length && <p className="empty max-w-4xl">There are no reports to review.</p>}
      {reports.map((report) => (
        <article className="card-pad max-w-4xl space-y-4" key={report._id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {report.reportedUser?.fullName || 'Unknown user'}
                <span className={report.reportedUser?.isActive ? 'badge-brand' : 'badge-neutral'}>
                  Account {report.reportedUser?.isActive ? 'active' : 'inactive'}
                </span>
              </p>
              <p className="text-sm text-ink-soft">Reported by {report.reporter?.fullName || 'Unknown user'}</p>
            </div>
            <p className="text-xs text-ink-muted">{new Date(report.createdAt).toLocaleDateString()}</p>
          </div>
          <p className="whitespace-pre-wrap rounded-xl bg-canvas p-4 text-sm text-ink">{report.reason}</p>
          {(report.decision || 'pending') === 'pending' ? (
            <div className="space-y-2">
              <label className="field-label" htmlFor={`review-${report._id}`}>
                Review note
              </label>
              <textarea
                className="input"
                id={`review-${report._id}`}
                maxLength={1000}
                minLength={5}
                onChange={(event) => setNotes({ ...notes, [report._id]: event.target.value })}
                placeholder="Record why this report was dismissed or what action was taken"
                rows={3}
                value={notes[report._id] || ''}
              />
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  className="btn-secondary btn-sm"
                  disabled={(notes[report._id] || '').trim().length < 5 || reviewMutation.isPending}
                  onClick={() => reviewMutation.mutate({
                    reportId: report._id,
                    decision: 'dismissed',
                    action: 'none',
                    adminNote: notes[report._id].trim(),
                  })}
                  type="button"
                >
                  Dismiss report
                </button>
                <button
                  className="btn-danger btn-sm"
                  disabled={(notes[report._id] || '').trim().length < 5 || reviewMutation.isPending}
                  onClick={() => {
                    if (window.confirm('Deactivate this account and record the moderation action?')) {
                      reviewMutation.mutate({
                        reportId: report._id,
                        decision: 'actioned',
                        action: 'deactivate',
                        adminNote: notes[report._id].trim(),
                      });
                    }
                  }}
                  type="button"
                >
                  Deactivate account
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-canvas p-4 text-sm text-ink">
              <p className="font-medium">
                {report.decision === 'dismissed' ? 'Dismissed' : 'Action taken'}
                {report.action === 'deactivate' ? ' · account deactivated' : ''}
              </p>
              <p>{report.adminNote}</p>
              <p className="mt-1 text-xs text-ink-muted">
                Reviewed by {report.reviewedBy?.fullName || 'admin'}
                {report.reviewedAt ? ` on ${new Date(report.reviewedAt).toLocaleDateString()}` : ''}
              </p>
            </div>
          )}
          {reviewMutation.error && reviewMutation.variables?.reportId === report._id && (
            <p className="field-error">Could not save this review.</p>
          )}
        </article>
      ))}
    </section>
  );
}

export default AdminReportsList;
