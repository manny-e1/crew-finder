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
    <div className="space-y-1">
      {asset.title && <p className="text-sm font-medium">{asset.title}</p>}
      {asset.kind === 'REEL' ? (
        <video
          src={asset.url}
          poster={asset.thumbnailUrl}
          controls
          preload="none"
          className="w-full max-w-md rounded-lg"
        />
      ) : (
        <audio src={asset.url} controls preload="none" className="w-full max-w-md" />
      )}
      {isOwner && (
        <button
          type="button"
          className="text-sm text-red-600 hover:underline"
          onClick={() => onDelete(asset._id)}
        >
          Delete
        </button>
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
    <section className="space-y-6 py-4">
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Reels</h2>
        {reels.map((asset) => (
          <MediaItem key={asset._id} asset={asset} isOwner={isOwner} onDelete={remove.mutate} />
        ))}
        {isOwner && reels.length < 3 && (
          <MediaUploadField
            kind="video"
            label="Upload reel"
            onUpload={async (file, onProgress) => {
              await uploadReel(file, undefined, onProgress);
              await refresh();
            }}
          />
        )}
      </div>
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Voice samples</h2>
        {voiceSamples.map((asset) => (
          <MediaItem key={asset._id} asset={asset} isOwner={isOwner} onDelete={remove.mutate} />
        ))}
        {isOwner && voiceSamples.length < 3 && (
          <MediaUploadField
            kind="audio"
            label="Upload voice sample"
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
