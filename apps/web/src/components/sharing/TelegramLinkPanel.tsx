import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { PaperAirplaneIcon } from '@heroicons/react/24/outline';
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
    <section>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <PaperAirplaneIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="section-title">Telegram alerts</h2>
              {status.linked && <span className="badge-brand">Connected</span>}
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              {status.linked
                ? `New auditions that match your talent, gender and region are sent to your Telegram${
                    status.botUsername ? ` by @${status.botUsername}` : ''
                  }.`
                : 'Get new auditions that match your profile on Telegram.'}
            </p>
          </div>
          {status.linked ? (
            <>
              <button
                className="btn-secondary btn-sm"
                disabled={disconnect.isPending}
                onClick={() => disconnect.mutate()}
                type="button"
              >
                {disconnect.isPending ? 'Disconnecting…' : 'Disconnect Telegram'}
              </button>
              {disconnect.error && <p className="field-error">{errorMessage(disconnect.error)}</p>}
            </>
          ) : (
            <>
              <button
                className="btn-primary btn-sm"
                disabled={connect.isPending}
                onClick={() => connect.mutate()}
                type="button"
              >
                {connect.isPending ? 'Preparing link…' : 'Connect Telegram'}
              </button>
              {linkUrl && (
                <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-soft">
                  Press Start in Telegram to finish.{' '}
                  <a className="link" href={linkUrl} rel="noopener noreferrer" target="_blank">
                    Open Telegram
                  </a>{' '}
                  if it didn't open. The link works for 15 minutes.
                </p>
              )}
              {connect.error && <p className="field-error">{errorMessage(connect.error)}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default TelegramLinkPanel;
