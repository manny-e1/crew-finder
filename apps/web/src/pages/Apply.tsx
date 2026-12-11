import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { createApplication } from '../services/applicationService';
import { AxiosError } from 'axios';
import { uploadSelfTape, validateMediaFile } from '../services/mediaService';
import { CloudArrowUpIcon, VideoCameraIcon } from '@heroicons/react/24/outline';

function Apply() {
  const [applicationLetter, setApplicationLetter] = useState('');
  const [selfTape, setSelfTape] = useState<File | null>(null);
  const [selfTapeError, setSelfTapeError] = useState<string | null>(null);
  const [tapeProgress, setTapeProgress] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { id } = useParams();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { isPending, error, mutate } = useMutation<
    any,
    AxiosError<
      | {
          message:
            | { auditionPostId?: string; applicationLetter?: string }
            | string;
        }
      | any,
      any
    >,
    { auditionPostId: string; applicationLetter: string }
  >({ mutationFn: createApplication, onSuccess: async (application) => {
      if (selfTape) {
        setTapeProgress(0);
        try {
          await uploadSelfTape(application._id, selfTape, setTapeProgress);
        } catch {
          setTapeProgress(null);
          setNotice(
            'Your application was sent, but the self-tape could not be uploaded. You can add it from My applications.'
          );
          return;
        } finally {
          setTapeProgress(null);
        }
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auditionPost', 'detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['searchAudition'] }),
        queryClient.invalidateQueries({ queryKey: ['auditionPosts'] }),
      ]);
      navigate(`/auditions/${id}`);
    } });
  const submitHandler = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selfTape) {
      const problem = validateMediaFile(selfTape, 'video');
      if (problem) {
        setSelfTapeError(problem);
        return;
      }
    }

    mutate({
      auditionPostId: id!,
      applicationLetter,
    });
  };
  return (
    <div className="page-narrow">
      <h1 className="page-title">Apply to this audition</h1>
      <p className="page-subtitle">
        Introduce yourself and explain why you’re a strong candidate for this role.
      </p>
      <form className="card-pad mt-6 space-y-6" onSubmit={submitHandler}>
        <div>
          <label htmlFor="applicationLetter" className="field-label">
            Application letter
          </label>
          <textarea
            className="input min-h-48 resize-y"
            rows={8}
            cols={80}
            minLength={25}
            maxLength={500}
            name="applicationLetter"
            id="applicationLetter"
            placeholder="Hi, I'm…"
            required
            value={applicationLetter}
            onChange={(e) => setApplicationLetter(e.target.value)}
          />
          <p className="field-hint flex justify-between">
            <span>Between 25 and 500 characters.</span>
            <span>{applicationLetter.length}/500</span>
          </p>
          {error && (error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter'] && (
            <p className="field-error">
              {(error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter']}
            </p>
          )}
          {error && (error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId'] && (
            <p className="field-error">
              {(error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId']}
            </p>
          )}
          {error &&
            (error as import('axios').AxiosError<any>).response?.data &&
            !(error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter'] &&
            !(error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId'] && (
              <p className="field-error">
                {(error as import('axios').AxiosError<any>).response?.data!['message']}
              </p>
            )}
        </div>
        <div>
          <span className="field-label">
            Self-tape <span className="font-normal text-ink-muted">(optional)</span>
          </span>
          <label
            htmlFor="selfTape"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-canvas px-6 py-8 text-center transition-colors hover:border-brand-300 hover:bg-brand-50"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-line">
              {selfTape ? (
                <VideoCameraIcon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <CloudArrowUpIcon className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            {selfTape ? (
              <>
                <span className="max-w-full truncate text-sm font-medium text-ink">{selfTape.name}</span>
                <span className="text-xs text-ink-muted">Click to choose a different video</span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-ink">
                  <span className="text-brand-600">Choose a video</span> to upload
                </span>
                <span className="text-xs text-ink-muted">MP4, WebM or MOV</span>
              </>
            )}
            <input
              id="selfTape"
              type="file"
              accept=".mp4,.webm,.mov,video/*"
              className="sr-only"
              onChange={(e) => {
                setSelfTape(e.target.files?.[0] ?? null);
                setSelfTapeError(null);
              }}
            />
          </label>
          {selfTapeError && <p className="field-error">{selfTapeError}</p>}
          {tapeProgress !== null && (
            <div className="mt-3">
              <p className="text-xs text-ink-soft">Uploading self-tape {tapeProgress}%</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line-soft">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${tapeProgress}%` }} />
              </div>
            </div>
          )}
        </div>
        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <p>{notice}</p>
            <button
              type="button"
              className="mt-2 font-medium underline"
              onClick={() => navigate(`/auditions/${id}`)}
            >
              Continue
            </button>
          </div>
        )}
        <button
          type="submit"
          className="btn-primary w-full"
          disabled={isPending || tapeProgress !== null || notice !== null}
        >
          {isPending || tapeProgress !== null ? 'Sending...' : 'Send application'}
        </button>
      </form>
    </div>
  );
}

export default Apply;
