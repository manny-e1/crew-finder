import { AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAtom } from 'jotai';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import { Status } from '../enums/enums';
import {
  deleteApplication,
  getAllApplications,
  IApplication,
} from '../services/applicationService';
import { statusLabel } from '../components/pipeline/pipeline';
import ApplicationSelfTape from '../components/media/ApplicationSelfTape';
import StatusBadge from '../components/pipeline/StatusBadge';
import { BriefcaseIcon } from '@heroicons/react/24/outline';

function MyApplicationsPage() {
  const [currentUser] = useAtom(currentUserAtom);
  const queryClient = useQueryClient();
  const {
    data: applications,
    isPending,
    error,
  } = useQuery({
    queryKey: ['myApplications', currentUser?.id],
    queryFn: getAllApplications
  });
  const {
    mutate: withdraw,
    isPending: isWithdrawing,
    error: withdrawError,
  } = useMutation(
    { mutationFn: deleteApplication, onSuccess: async (_, applicationId) => {
        const application = queryClient
          .getQueryData<IApplication[]>(['myApplications', currentUser?.id])
          ?.find((item) => item._id === applicationId);
        const refreshes = [
          queryClient.invalidateQueries({
            queryKey: ['myApplications', currentUser?.id],
          }),
          queryClient.invalidateQueries({ queryKey: ['applications'] }),
          queryClient.invalidateQueries({ queryKey: ['searchAudition'] }),
          queryClient.invalidateQueries({ queryKey: ['auditionPosts'] }),
        ];
        if (application?.auditionPostId?._id) {
          refreshes.push(
            queryClient.invalidateQueries({
              queryKey: ['auditionPost', 'detail', application.auditionPostId._id],
            })
          );
        }
        await Promise.all(refreshes);
      }, onError: () =>
        queryClient.invalidateQueries({
          queryKey: ['myApplications', currentUser?.id],
        }) }
  );
  const myApplications = applications?.filter(
    (application) => application.applicantId?._id === currentUser?.id
  );

  if (isPending) {
    return (
      <div className="page-narrow">
        <p className="text-sm text-ink-soft">Loading your applications...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="page-narrow">
        <p className="field-error">
          {(error as import('axios').AxiosError<any>).response?.data.message || error.message}
        </p>
      </div>
    );
  }

  return (
    <main className="page-narrow">
      <h1 className="page-title">My applications</h1>
      <p className="page-subtitle">Track every audition you’ve applied to and where it stands.</p>
      <div className="mt-6">
        {!myApplications?.length ? (
          <div className="empty">
            <BriefcaseIcon className="mx-auto mb-3 h-8 w-8 text-ink-muted" aria-hidden="true" />
            <p className="font-medium text-ink">No applications yet</p>
            <p className="mt-1">You have not applied to any auditions yet.</p>
            <Link className="btn-primary btn-sm mt-4" to="/">
              Browse auditions
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {myApplications.map((application) => (
              <li className="card-pad" key={application._id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <Link
                      className="block text-lg font-semibold text-ink hover:text-brand-700"
                      to={`/auditions/${application.auditionPostId._id}`}
                    >
                      {application.auditionPostId.title}
                    </Link>
                    <StatusBadge status={application.applicationStatus} />
                  </div>
                  {application.applicationStatus === Status.APPLIED && (
                    <button
                      className="btn-danger btn-sm"
                      disabled={isWithdrawing}
                      onClick={() => {
                        if (window.confirm('Withdraw this application?')) {
                          withdraw(application._id);
                        }
                      }}
                      type="button"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-ink-soft">
                  {application.applicationLetter}
                </p>
                <div className="mt-4">
                  <ApplicationSelfTape applicationId={application._id} canUpload />
                </div>
                {application.statusHistory?.length ? (
                  <ol className="mt-5 space-y-3 border-l-2 border-line-soft pl-4">
                    {application.statusHistory.map((event, index) => (
                      <li
                        className="relative text-sm text-ink-soft"
                        key={`${event.changedAt}-${index}`}
                      >
                        <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-brand-500" />
                        <span className="font-medium text-ink">
                          {statusLabel(event.status)}
                        </span>
                        <span className="text-ink-muted"> · {new Date(event.changedAt).toLocaleString()}</span>
                        {event.changedBy?.fullName && (
                          <span className="text-ink-muted"> · {event.changedBy.fullName}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                ) : application.createdAt ? (
                  <p className="mt-4 text-xs text-ink-muted">
                    Submitted {new Date(application.createdAt).toLocaleDateString()}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      {withdrawError && (
        <p className="field-error mt-4">
          {(withdrawError as AxiosError<{ message: string }>).response?.data?.message ||
            'Could not withdraw this application. Refresh the page and try again.'}
        </p>
      )}
    </main>
  );
}

export default MyApplicationsPage;
