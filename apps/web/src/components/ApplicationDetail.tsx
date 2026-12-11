import { XMarkIcon } from '@heroicons/react/24/outline';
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
      <div className="fixed inset-0 z-100 bg-ink/40 backdrop-blur-[2px]"></div>
      <div
        className="fixed top-1/2 left-1/2 z-100 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-white"
        role="dialog"
        aria-modal="true"
        aria-label="Application details"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-line-soft bg-white px-5 py-4 md:px-6">
          <h2 className="section-title">Application</h2>
          <XMarkIcon
            className="h-9 w-9 cursor-pointer rounded-full p-2 text-ink-soft hover:bg-canvas hover:text-ink"
            role="button"
            aria-label="Close"
            onClick={clickHandler}
          />
        </div>
        {isPending && (
          <div className="flex items-center justify-center py-12">
            <MoonLoader size={32} color="#0f5c45" />
          </div>
        )}
        {error && (
          <div className="px-5 py-8 text-center md:px-6">
            <p className="field-error">
              {(error as import('axios').AxiosError<any>).response?.data!['message']}
            </p>
          </div>
        )}
        {isSuccess && (
          <div className="space-y-6 px-5 py-5 md:px-6">
            <div className="flex items-center gap-3">
              <span className="avatar h-12 w-12 text-base">
                {application?.applicantId?.fullName?.charAt(0)?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-semibold text-ink">
                    {application?.applicantId?.fullName}
                  </p>
                  <VerifiedBadge verification={application?.applicantId?.verification} />
                </div>
                <p className="text-sm text-ink-soft">
                  {capitalizeFirstLetter(application?.applicantId?.talent!)}
                </p>
              </div>
              <StatusBadge className="shrink-0" status={application.applicationStatus} />
            </div>

            <div>
              <h3 className="text-xs font-medium tracking-wide text-ink-muted">Application letter</h3>
              <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink">
                {application?.applicationLetter}
              </p>
            </div>

            <ApplicationSelfTape applicationId={applicationId} canUpload={false} />

            <div>
              <h3 className="text-xs font-medium tracking-wide text-ink-muted">About the applicant</h3>
              <dl className="mt-2 divide-y divide-line-soft rounded-xl border border-line-soft text-sm">
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-ink-soft">Name</dt>
                  <dd className="truncate font-medium text-ink">{application?.applicantId?.fullName}</dd>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-ink-soft">Email</dt>
                  <dd className="truncate font-medium text-ink">{application?.applicantId?.email!}</dd>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-ink-soft">Role</dt>
                  <dd className="truncate font-medium text-ink">{application?.applicantId?.role}</dd>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-ink-soft">Talent</dt>
                  <dd className="truncate font-medium text-ink">
                    {capitalizeFirstLetter(application?.applicantId?.talent!)}
                  </dd>
                </div>
              </dl>
            </div>

            {application?.statusHistory?.length ? (
              <div>
                <h3 className="text-xs font-medium tracking-wide text-ink-muted">Status history</h3>
                <ol className="mt-2 space-y-3 border-l-2 border-line-soft pl-4">
                  {application.statusHistory.map((event, index) => (
                    <li className="relative text-sm text-ink-soft" key={`${event.changedAt}-${index}`}>
                      <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-brand-500" />
                      <span className="font-medium text-ink">
                        {statusLabel(event.status)}
                      </span>
                      <span className="text-ink-muted"> · {new Date(event.changedAt).toLocaleString()}</span>
                      {event.changedBy?.fullName && (
                        <span className="text-ink-muted"> · {event.changedBy.fullName}</span>
                      )}
                      {event.note && <p className="mt-0.5 text-ink-soft italic">{event.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            <form className="space-y-4 rounded-xl bg-canvas p-4" onSubmit={submitHandler}>
              <label className="block">
                <span className="field-label">Move to</span>
                <select
                  className="input"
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
              <label className="block">
                <span className="field-label">
                  Note <span className="font-normal text-ink-muted">(optional)</span>
                </span>
                <textarea
                  className="input"
                  disabled={isUpdating}
                  maxLength={500}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  value={note}
                />
              </label>
              <div className="flex items-center justify-end gap-3">
                {isUpdating && <p className="text-sm text-ink-soft">Updating...</p>}
                <button
                  className="btn-primary"
                  disabled={isUpdating || !nextStatus}
                  type="submit"
                >
                  Move
                </button>
              </div>
              {updateError && (
                <p className="field-error">
                  {updateError.response?.data!['message']}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </>
  );
}

export default ApplicationDetail;
