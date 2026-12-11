import { TrashIcon } from '@heroicons/react/24/outline';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MediaAssetDto } from '@crew-finder/contracts';
import MediaUploadField from './MediaUploadField';
import {
  deleteMedia,
  getUserMedia,
  uploadReel,
  uploadVoiceSample,
} from '../../services/mediaService';

function MediaItem({
  asset,
  isOwner,
  onDelete,
}: {
  asset: MediaAssetDto;
  isOwner: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-line-soft bg-canvas p-3">
      {asset.kind === 'REEL' ? (
        <video
          src={asset.url}
          poster={asset.thumbnailUrl}
          controls
          preload="none"
          className="aspect-video w-full rounded-xl bg-ink"
        />
      ) : (
        <audio src={asset.url} controls preload="none" className="w-full" />
      )}
      {(asset.title || isOwner) && (
        <div className="flex items-center justify-between gap-2 px-1">
          <p className="truncate text-sm font-medium text-ink">{asset.title}</p>
          {isOwner && (
            <button
              type="button"
              className="btn-danger btn-sm"
              onClick={() => onDelete(asset._id)}
            >
              <TrashIcon className="h-4 w-4" aria-hidden="true" />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ProfileMedia({ userId, isOwner }: { userId: string; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ['media', 'user', userId];
  const { data } = useQuery({ queryKey, queryFn: () => getUserMedia(userId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const remove = useMutation({ mutationFn: deleteMedia, onSuccess: refresh });

  const reels = data?.reels ?? [];
  const voiceSamples = data?.voiceSamples ?? [];
  if (!isOwner && reels.length === 0 && voiceSamples.length === 0) return null;

  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="section-title">Reels</h2>
          {isOwner && <span className="text-xs text-ink-muted">{reels.length} of 3</span>}
        </div>
        {reels.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {reels.map((asset) => (
              <MediaItem key={asset._id} asset={asset} isOwner={isOwner} onDelete={remove.mutate} />
            ))}
          </div>
        ) : (
          !isOwner && <p className="text-sm text-ink-muted">No reels yet.</p>
        )}
        {isOwner && reels.length < 3 && (
          <MediaUploadField
            kind="video"
            label={reels.length ? 'Upload another reel' : 'Upload your first reel'}
            onUpload={async (file, onProgress) => {
              await uploadReel(file, undefined, onProgress);
              await refresh();
            }}
          />
        )}
      </div>
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="section-title">Voice samples</h2>
          {isOwner && <span className="text-xs text-ink-muted">{voiceSamples.length} of 3</span>}
        </div>
        {voiceSamples.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {voiceSamples.map((asset) => (
              <MediaItem key={asset._id} asset={asset} isOwner={isOwner} onDelete={remove.mutate} />
            ))}
          </div>
        ) : (
          !isOwner && <p className="text-sm text-ink-muted">No voice samples yet.</p>
        )}
        {isOwner && voiceSamples.length < 3 && (
          <MediaUploadField
            kind="audio"
            label={voiceSamples.length ? 'Upload another voice sample' : 'Upload your first voice sample'}
            onUpload={async (file, onProgress) => {
              await uploadVoiceSample(file, undefined, onProgress);
              await refresh();
            }}
          />
        )}
      </div>
    </section>
  );
}

export default ProfileMedia;
