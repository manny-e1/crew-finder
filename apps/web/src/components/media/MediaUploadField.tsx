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

  return (
    <div className="space-y-1">
      <label className="inline-block cursor-pointer rounded-full border border-indigo-600 px-4 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
        {progress === null ? label : `Uploading ${progress}%`}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          disabled={progress !== null}
          onChange={(e) => changeHandler(e.target.files?.[0])}
        />
      </label>
      {progress !== null && (
        <div className="h-1 w-48 overflow-hidden rounded bg-gray-200">
          <div className="h-1 bg-indigo-600" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default MediaUploadField;
