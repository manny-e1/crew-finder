import { MicrophoneIcon, VideoCameraIcon } from '@heroicons/react/24/outline';
import { useRef, useState } from 'react';
import { mediaErrorMessage, validateMediaFile } from '../../services/mediaService';

interface MediaUploadFieldProps {
  kind: 'video' | 'audio';
  label: string;
  onUpload: (file: File, onProgress: (percent: number) => void) => Promise<unknown>;
}

function MediaUploadField({ kind, label, onUpload }: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept =
    kind === 'video' ? '.mp4,.webm,.mov,video/*' : '.mp3,.m4a,.wav,.ogg,audio/*';

  const changeHandler = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateMediaFile(file, kind);
    if (problem) {
      setError(problem);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setError(null);
    setProgress(0);
    try {
      await onUpload(file, setProgress);
    } catch (uploadError) {
      setError(mediaErrorMessage(uploadError));
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const Icon = kind === 'video' ? VideoCameraIcon : MicrophoneIcon;
  const hint = kind === 'video' ? 'MP4, WebM or MOV' : 'MP3, M4A, WAV or OGG';

  return (
    <div className="w-full">
      <label
        className={`flex items-center gap-3 rounded-card border-2 border-dashed px-4 py-3.5 transition-colors ${
          progress === null
            ? 'cursor-pointer border-line bg-canvas hover:border-brand-300 hover:bg-brand-50'
            : 'cursor-wait border-brand-200 bg-brand-50'
        }`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-line">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-ink">
            {progress === null ? label : `Uploading ${progress}%`}
          </span>
          {progress === null ? (
            <span className="block text-xs text-ink-muted">{hint}</span>
          ) : (
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white">
              <span
                className="block h-full rounded-full bg-brand-600 transition-[width]"
                style={{ width: `${progress}%` }}
              />
            </span>
          )}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={progress !== null}
          onChange={(e) => changeHandler(e.target.files?.[0])}
        />
      </label>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export default MediaUploadField;
