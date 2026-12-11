import { TrashIcon } from '@heroicons/react/24/outline';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import MediaUploadField from './MediaUploadField';
import {
  deleteSelfTape,
  getSelfTape,
  uploadSelfTape,
} from '../../services/mediaService';

function ApplicationSelfTape({
  applicationId,
  canUpload,
}: {
  applicationId: string;
  canUpload: boolean;
}) {
  const queryClient = useQueryClient();
  const queryKey = ['media', 'selfTape', applicationId];
  const { data: tape } = useQuery({
    queryKey,
    queryFn: () => getSelfTape(applicationId),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: () => deleteSelfTape(applicationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (!tape && !canUpload) return null;

  return (
    <div className="space-y-3">
      {tape && (
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-ink-muted">Self-tape</p>
          <video
            src={tape.url}
            poster={tape.thumbnailUrl}
            controls
            preload="none"
            className="aspect-video w-full max-w-md rounded-xl border border-line bg-ink"
          />
        </div>
      )}
      {canUpload && (
        <div className="flex max-w-md flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <MediaUploadField
              kind="video"
              label={tape ? 'Replace self-tape' : 'Add self-tape'}
              onUpload={async (file, onProgress) => {
                await uploadSelfTape(applicationId, file, onProgress);
                await queryClient.invalidateQueries({ queryKey });
              }}
            />
          </div>
          {tape && (
            <button
              type="button"
              className="btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-700"
              onClick={() => remove.mutate()}
            >
              <TrashIcon className="h-4 w-4" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ApplicationSelfTape;
