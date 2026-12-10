import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useState } from 'react';
import {
  createTelegramLinkToken,
  getTelegramStatus,
  unlinkTelegram,
} from '../../services/telegramService';

type ApiError = AxiosError<{ message?: string }>;

function errorMessage(error: ApiError | null) {
  return error?.response?.data?.message || error?.message;
}

function TelegramLinkPanel() {
  const queryClient = useQueryClient();
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const { data: status } = useQuery({
    queryKey: ['telegramStatus'],
    queryFn: getTelegramStatus,
  });

  const connect = useMutation<{ url: string }, ApiError>({
    mutationFn: createTelegramLinkToken,
    onSuccess: ({ url }) => {
      setLinkUrl(url);
      window.open(url, '_blank', 'noopener,noreferrer');
    },
  });

  const disconnect = useMutation<void, ApiError>({
    mutationFn: unlinkTelegram,
    onSuccess: () => {
      setLinkUrl(null);
      queryClient.invalidateQueries({ queryKey: ['telegramStatus'] });
    },
  });

  if (!status?.configured) return null;

  return (
    <section className="space-y-2 border-b-2 px-5 py-4">
      <h2 className="text-xl font-bold">Telegram alerts</h2>
      {status.linked ? (
        <>
          <p className="text-sm text-gray-700">
            New auditions that match your talent, gender and region are sent to
            your Telegram{status.botUsername ? ` by @${status.botUsername}` : ''}.
          </p>
          <button
            className="rounded border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
            disabled={disconnect.isPending}
            onClick={() => disconnect.mutate()}
            type="button"
          >
            {disconnect.isPending ? 'Disconnecting…' : 'Disconnect Telegram'}
          </button>
          {disconnect.error && (
            <p className="text-sm text-red-500">{errorMessage(disconnect.error)}</p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-gray-700">
            Get new auditions that match your profile on Telegram.
          </p>
          <button
            className="rounded bg-sky-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            disabled={connect.isPending}
            onClick={() => connect.mutate()}
            type="button"
          >
            {connect.isPending ? 'Preparing link…' : 'Connect Telegram'}
          </button>
          {linkUrl && (
            <p className="text-sm text-gray-700">
              Press Start in Telegram to finish.{' '}
              <a
                className="text-indigo-700 underline"
                href={linkUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open Telegram
              </a>{' '}
              if it didn't open. The link works for 15 minutes.
            </p>
          )}
          {connect.error && (
            <p className="text-sm text-red-500">{errorMessage(connect.error)}</p>
          )}
        </>
      )}
    </section>
  );
}

export default TelegramLinkPanel;
