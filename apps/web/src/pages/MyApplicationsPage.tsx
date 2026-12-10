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
import StatusBadge from '../components/pipeline/StatusBadge';
import { statusLabel } from '../components/pipeline/pipeline';
import ApplicationSelfTape from '../components/media/ApplicationSelfTape';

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
    return <p className="mx-auto mt-10 max-w-4xl text-center">Loading your applications...</p>;
  }
  if (error) {
    return (
      <p className="mx-auto mt-10 max-w-4xl text-center text-red-600">
        {(error as import('axios').AxiosError<any>).response?.data.message || error.message}
      </p>
    );
  }

  return (
    <main className="mx-auto mt-8 max-w-4xl px-4">
      <h1 className="mb-5 text-2xl font-semibold">My applications</h1>
      {!myApplications?.length ? (
        <p className="rounded-lg bg-white p-6 text-gray-600">
          You have not applied to any auditions yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {myApplications.map((application) => (
            <li className="rounded-lg bg-white p-5 shadow-sm" key={application._id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Link
                    className="text-lg font-medium text-indigo-700 hover:underline"
                    to={`/auditions/${application.auditionPostId._id}`}
                  >
                    {application.auditionPostId.title}
                  </Link>
                  <p className="mt-1 text-sm text-gray-600">
                    Status: <StatusBadge status={application.applicationStatus} />
                  </p>
                </div>
                {application.applicationStatus === Status.APPLIED && (
                  <button
                    className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 disabled:opacity-50"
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
              <p className="mt-3 text-sm text-gray-700 line-clamp-3">
                {application.applicationLetter}
              </p>
              <ApplicationSelfTape applicationId={application._id} canUpload />
              {application.statusHistory?.length ? (
                <ol className="mt-4 space-y-2 border-l border-gray-200 pl-4">
                  {application.statusHistory.map((event, index) => (
                    <li className="text-sm text-gray-600" key={`${event.changedAt}-${index}`}>
                      <span className="font-medium text-gray-800">
                        {statusLabel(event.status)}
                      </span>
                      <span> · {new Date(event.changedAt).toLocaleString()}</span>
                      {event.changedBy?.fullName && <span> · {event.changedBy.fullName}</span>}
                    </li>
                  ))}
                </ol>
              ) : application.createdAt ? (
                <p className="mt-4 text-sm text-gray-500">
                  Submitted {new Date(application.createdAt).toLocaleDateString()}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {withdrawError && (
        <p className="mt-4 text-sm text-red-600">
          {(withdrawError as AxiosError<{ message: string }>).response?.data?.message ||
            'Could not withdraw this application. Refresh the page and try again.'}
        </p>
      )}
    </main>
  );
}

export default MyApplicationsPage;
