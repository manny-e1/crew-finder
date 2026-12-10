import { XMarkIcon } from '@heroicons/react/24/solid';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useAtom } from 'jotai';
import type { ApplicationStatus } from '@crew-finder/contracts';
import { FormEvent, MouseEvent, useState } from 'react';
import { MoonLoader } from 'react-spinners';
import { applicationVisibilityAtom } from '../atoms/changeElementVIsibilityAtoms';
import {
  getApplicationById,
  IApplication,
  moveApplication,
} from '../services/applicationService';
import { capitalizeFirstLetter } from '../util/firstLetterCapitalizer';
import StatusBadge from './pipeline/StatusBadge';
import { allowedTargets, STATUS_LABELS, statusLabel } from './pipeline/pipeline';
import VerifiedBadge from './trust/VerifiedBadge';
import ApplicationSelfTape from './media/ApplicationSelfTape';

function ApplicationDetail({
  applicationId,
  auditionPostId,
}: {
  applicationId: string;
  auditionPostId: string;
}) {
  // const [status, setStatus] = useState(application?.applicationStatus);
  const [_, setApplicationVisibility] = useAtom(applicationVisibilityAtom);
  const [nextStatus, setNextStatus] = useState<ApplicationStatus | ''>('');
  const [note, setNote] = useState('');
  const queryClient = useQueryClient();
  const {
    isPending,
    error,
    isSuccess,
    data: application,
  } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: () => getApplicationById(applicationId)
  });
  const {
    isPending: isUpdating,
    error: updateError,
    mutate,
  } = useMutation<
    IApplication,
    AxiosError<{ message: string }, any>,
    { id: string; status: ApplicationStatus; note?: string }
  >({ mutationFn: moveApplication, onSuccess: async () => {
      setNextStatus('');
      setNote('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['application', applicationId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['applications', auditionPostId],
        }),
      ]);
    } });
  const clickHandler = (e: MouseEvent<SVGSVGElement>) => {
    e.preventDefault();
    setApplicationVisibility({ display: 'hidden' });
  };
  const submitHandler = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nextStatus) return;
    mutate({ id: applicationId, status: nextStatus, note: note.trim() || undefined });
  };

  return (
    <>
      <div className="z-100 fixed inset-0 bg-black opacity-70"></div>
      <div className="z-100 fixed top-[50%] left-[50%] w-[80%] -translate-x-[50%] -translate-y-[50%] transform  rounded bg-gray-200 md:w-[40%]">
        <div className="flex justify-end ">
          <XMarkIcon
            className="mt-2 mr-2 h-7 w-7 cursor-pointer hover:text-red-500 "
            onClick={clickHandler}
          />
        </div>
        {isPending && (
          <div className="flex h-full w-full items-center justify-center">
            <MoonLoader />{' '}
          </div>
        )}
        {error && (
          <div className="flex h-full w-full items-center justify-center">
            <div className="text-red-500-text-sm">
              {(error as import('axios').AxiosError<any>).response?.data!['message']}
            </div>
          </div>
        )}
        {isSuccess && (
          <div className="px-5 py-5">
            <p className="">Application Letter:</p>
            <p className="text-size-sm pt-1 font-light line-clamp-3">
              {application?.applicationLetter}
            </p>
            <ApplicationSelfTape applicationId={applicationId} canUpload={false} />
            <div className="my-2 flex items-center space-x-2">
              <p className="">Application Status:</p>
              <StatusBadge status={application.applicationStatus} />
            </div>
            {application?.statusHistory?.length ? (
              <div className="my-4">
                <h3 className="pb-2">Status history</h3>
                <ol className="space-y-2 border-l border-gray-300 pl-4">
                  {application.statusHistory.map((event, index) => (
                    <li className="text-sm text-gray-700" key={`${event.changedAt}-${index}`}>
                      <span className="font-medium">
                        {statusLabel(event.status)}
                      </span>
                      <span> · {new Date(event.changedAt).toLocaleString()}</span>
                      {event.changedBy?.fullName && <span> · {event.changedBy.fullName}</span>}
                      {event.note && <p className="text-gray-600 italic">{event.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            <h3 className="pb-1">About the Applicant: </h3>
            <div className="space-y-1 pl-3 font-light">
              <div className="flex space-x-2 ">
                <p className="md:text-size-sm text-sm">Name: </p>
                <div className="flex space-x-1">
                  <p className="md:text-size-sm text-sm text-blue-400">
                    {application?.applicantId?.fullName}
                  </p>
                  <VerifiedBadge verification={application?.applicantId?.verification} />
                </div>
              </div>
              <div className="flex space-x-2">
                <p className="md:text-size-sm text-sm">Email: </p>
                <p className="md:text-size-sm text-sm">
                  {application?.applicantId?.email!}
                </p>
              </div>
              <div className="flex space-x-2">
                <p className="md:text-size-sm text-sm">Role: </p>
                <p className="md:text-size-sm text-sm">
                  {application?.applicantId?.role}
                </p>
              </div>
              <div className="flex space-x-2">
                <p className="md:text-size-sm text-sm">Talent: </p>
                <p className="md:text-size-sm text-sm">
                  {capitalizeFirstLetter(application?.applicantId?.talent!)}
                </p>
              </div>
            </div>
            <div className="mt-3 md:mt-8">
              <form className="space-y-2" onSubmit={submitHandler}>
                <label className="block text-sm">
                  Move to
                  <select
                    className="mt-1 block w-full rounded border-gray-300 py-1 text-sm"
                    disabled={isUpdating}
                    onChange={(e) => setNextStatus(e.target.value as ApplicationStatus | '')}
                    value={nextStatus}
                  >
                    <option value="">Choose a stage</option>
                    {allowedTargets(application.applicationStatus).map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Note (optional)
                  <textarea
                    className="mt-1 block w-full rounded border-gray-300 text-sm"
                    disabled={isUpdating}
                    maxLength={500}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    value={note}
                  />
                </label>
                <div className="flex items-center justify-end space-x-3">
                  {isUpdating && <p className="text-sm">Updating...</p>}
                  <button
                    className="rounded-full bg-indigo-600 py-0.5 px-10 text-white disabled:opacity-50"
                    disabled={isUpdating || !nextStatus}
                    type="submit"
                  >
                    Move
                  </button>
                </div>
              </form>
              {updateError && (
                <p className="text-sm text-red-500">
                  {updateError.response?.data!['message']}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default ApplicationDetail;
