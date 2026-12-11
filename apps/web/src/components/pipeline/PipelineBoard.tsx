import type { ApplicationStatus } from '@crew-finder/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useAtom } from 'jotai';
import { useMemo, useState } from 'react';
import { applicationVisibilityAtom } from '../../atoms/changeElementVIsibilityAtoms';
import { IApplication, moveApplication } from '../../services/applicationService';
import { getSelfTapeIds } from '../../services/mediaService';
import { canTransition, COLUMN_ORDER, groupByStatus, STATUS_LABELS } from './pipeline';
import PipelineColumn from './PipelineColumn';

type MoveVariables = { id: string; status: ApplicationStatus };

function PipelineBoard({
  auditionPostId,
  applications,
}: {
  auditionPostId: string;
  applications: IApplication[];
}) {
  const queryClient = useQueryClient();
  const [, setApplicationVisibility] = useAtom(applicationVisibilityAtom);
  const [dragging, setDragging] = useState<IApplication | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryKey = ['applications', auditionPostId];
  const { data: tapeIds } = useQuery({
    queryKey: ['selfTapeIds', auditionPostId],
    queryFn: () => getSelfTapeIds(auditionPostId),
  });
  const tapeSet = useMemo(() => new Set(tapeIds ?? []), [tapeIds]);
  const columns = useMemo(() => groupByStatus(applications), [applications]);

  const setError = (id: string, message?: string) =>
    setErrors((current) => {
      const next = { ...current };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });

  const { mutate, isPending, variables } = useMutation<
    IApplication,
    AxiosError<{ message: string }>,
    MoveVariables,
    { previous?: IApplication[] }
  >({
    mutationFn: moveApplication,
    onMutate: async ({ id, status }) => {
      setError(id);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<IApplication[]>(queryKey);
      queryClient.setQueryData<IApplication[]>(queryKey, (current) =>
        current?.map((item) => (item._id === id ? { ...item, applicationStatus: status } : item))
      );
      return { previous };
    },
    onError: (error, { id }, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      setError(
        id,
        error.response?.status === 409
          ? error.response.data?.message || 'That move is not allowed.'
          : 'Could not move this application. Try again.'
      );
    },
    onSettled: (_data, _error, { id }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ['application', id] }),
      ]),
  });

  const requestMove = (application: IApplication, status: ApplicationStatus) => {
    if (application.applicationStatus === status) return;
    if (!canTransition(application.applicationStatus, status)) {
      setError(
        application._id,
        `Cannot move from ${STATUS_LABELS[application.applicationStatus]} to ${STATUS_LABELS[status]}.`
      );
      return;
    }
    mutate({ id: application._id, status });
  };

  const handleDrop = (applicationId: string, status: ApplicationStatus) => {
    const application = applications.find((item) => item._id === applicationId);
    setDragging(null);
    if (application) requestMove(application, status);
  };

  return (
    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6">
      {COLUMN_ORDER.map((status) => (
        <PipelineColumn
          applications={columns[status]}
          canDrop={!dragging || canTransition(dragging.applicationStatus, status)}
          errors={errors}
          tapeIds={tapeSet}
          key={status}
          movingId={isPending ? variables?.id : undefined}
          onDragEnd={() => setDragging(null)}
          onDragStart={setDragging}
          onDrop={handleDrop}
          onMove={requestMove}
          onOpen={(application) => setApplicationVisibility({ display: 'flex', application })}
          status={status}
        />
      ))}
    </div>
  );
}

export default PipelineBoard;
