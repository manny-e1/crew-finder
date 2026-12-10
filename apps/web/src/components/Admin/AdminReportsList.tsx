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

  if (isPending) return <p className="p-4">Loading reports…</p>;
  if (error) return <p className="p-4 text-red-600">Could not load reports.</p>;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Profile reports</h2>
      {!reports.length && <p className="rounded bg-white p-5 text-gray-600">There are no reports to review.</p>}
      {reports.map((report) => (
        <article className="max-w-4xl space-y-3 rounded border bg-white p-5" key={report._id}>
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-medium">{report.reportedUser?.fullName || 'Unknown user'}</p>
              <p className="text-xs text-gray-500">
                Account {report.reportedUser?.isActive ? 'active' : 'inactive'}
              </p>
              <p className="text-sm text-gray-600">Reported by {report.reporter?.fullName || 'Unknown user'}</p>
            </div>
            <p className="text-sm text-gray-500">{new Date(report.createdAt).toLocaleDateString()}</p>
          </div>
          <p className="whitespace-pre-wrap rounded bg-gray-50 p-3 text-sm">{report.reason}</p>
          {(report.decision || 'pending') === 'pending' ? (
            <div className="space-y-2">
              <label className="block text-sm font-medium" htmlFor={`review-${report._id}`}>
                Review note
              </label>
              <textarea
                className="w-full rounded border-gray-300 text-sm"
                id={`review-${report._id}`}
                maxLength={1000}
                minLength={5}
                onChange={(event) => setNotes({ ...notes, [report._id]: event.target.value })}
                placeholder="Record why this report was dismissed or what action was taken"
                rows={3}
                value={notes[report._id] || ''}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded border px-3 py-2 text-sm disabled:opacity-50"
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
                  className="rounded bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50"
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
            <div className="rounded bg-gray-50 p-3 text-sm">
              <p className="font-medium">
                {report.decision === 'dismissed' ? 'Dismissed' : 'Action taken'}
                {report.action === 'deactivate' ? ' · account deactivated' : ''}
              </p>
              <p>{report.adminNote}</p>
              <p className="mt-1 text-gray-500">
                Reviewed by {report.reviewedBy?.fullName || 'admin'}
                {report.reviewedAt ? ` on ${new Date(report.reviewedAt).toLocaleDateString()}` : ''}
              </p>
            </div>
          )}
          {reviewMutation.error && reviewMutation.variables?.reportId === report._id && (
            <p className="text-sm text-red-600">Could not save this review.</p>
          )}
        </article>
      ))}
    </section>
  );
}

export default AdminReportsList;
