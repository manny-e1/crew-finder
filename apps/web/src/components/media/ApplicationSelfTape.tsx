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
    <div className="space-y-2 py-2">
      {tape && (
        <>
          <p className="text-sm font-medium">Self-tape</p>
          <video
            src={tape.url}
            poster={tape.thumbnailUrl}
            controls
            preload="none"
            className="w-full max-w-md rounded-lg"
          />
        </>
      )}
      {canUpload && (
        <div className="flex items-start gap-4">
          <MediaUploadField
            kind="video"
            label={tape ? 'Replace self-tape' : 'Add self-tape'}
            onUpload={async (file, onProgress) => {
              await uploadSelfTape(applicationId, file, onProgress);
              await queryClient.invalidateQueries({ queryKey });
            }}
          />
          {tape && (
            <button
              type="button"
              className="text-sm text-red-600 hover:underline"
              onClick={() => remove.mutate()}
            >
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ApplicationSelfTape;
