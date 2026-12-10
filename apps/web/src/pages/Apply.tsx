import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { createApplication } from '../services/applicationService';
import { AxiosError } from 'axios';
import { uploadSelfTape, validateMediaFile } from '../services/mediaService';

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
    <div className="fixed top-[50%] left-[50%] transform -translate-x-[50%] -translate-y-[50%] ">
      <form onSubmit={submitHandler}>
        <div className="space-y-3 mx-4">
          <label
            htmlFor="applicationLetter"
            className="block text sm font-medium text-gray-700"
          >
            Application Letter
          </label>

          <p className="text-sm font-light">
            Introduce yourself and explain why you’re a strong candidate for
            this role.{' '}
          </p>
          <div className="mt-2">
            <textarea
              className="w-full border-gray-300  rounded-lg shadow-sm
                                        focus:border-indigo-500 focus:ring-indigo-500"
              rows={8}
              cols={80}
              minLength={25}
              maxLength={500}
              name="applicationLetter"
              id="applicationLetter"
              required
              value={applicationLetter}
              onChange={(e) => setApplicationLetter(e.target.value)}
            />
          </div>
          {error && (error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter'] && (
            <p className="text-sm text-red-600">
              {(error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter']}
            </p>
          )}
          {error && (error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId'] && (
            <p className="text-sm text-red-600">
              {(error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId']}
            </p>
          )}
          {error &&
            (error as import('axios').AxiosError<any>).response?.data &&
            !(error as import('axios').AxiosError<any>).response?.data!['message']!['applicationLetter'] &&
            !(error as import('axios').AxiosError<any>).response?.data!['message']!['auditionPostId'] && (
              <p className="text-sm text-red-600">
                {(error as import('axios').AxiosError<any>).response?.data!['message']}
              </p>
            )}
          <div>
            <label
              htmlFor="selfTape"
              className="block text-sm font-medium text-gray-700"
            >
              Self-tape (optional)
            </label>
            <input
              id="selfTape"
              type="file"
              accept=".mp4,.webm,.mov,video/*"
              onChange={(e) => {
                setSelfTape(e.target.files?.[0] ?? null);
                setSelfTapeError(null);
              }}
            />
            {selfTapeError && <p className="text-sm text-red-600">{selfTapeError}</p>}
            {tapeProgress !== null && (
              <p className="text-sm">Uploading self-tape {tapeProgress}%</p>
            )}
          </div>
          {notice && (
            <div className="text-sm text-amber-700">
              <p>{notice}</p>
              <button
                type="button"
                className="underline"
                onClick={() => navigate(`/auditions/${id}`)}
              >
                Continue
              </button>
            </div>
          )}
        </div>
        <div className="m-5 flex items-center justify-center">
          <button
            type="submit"
            className="w-full py-2 px-4 
                                    border border-transparent rounded-full shadow-sm 
                                    font-medium text-white bg-indigo-600 hover:bg-indigo-700 
                                    disabled:opacity-50
                                    focus:outline-none focus:ring-2 focus:ring-offset-2 
                                    text-md
                                    focus:ring-indigo-500"
            disabled={isPending || tapeProgress !== null || notice !== null}
          >
            {isPending || tapeProgress !== null ? 'Loading...' : 'Apply'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Apply;
