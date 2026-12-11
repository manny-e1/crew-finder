import {
  CheckIcon,
  EllipsisHorizontalIcon,
  LinkIcon,
  PaperAirplaneIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';
import { shareUrl } from '../../services/publicService';

function ShareButton({
  kind,
  id,
  title,
}: {
  kind: 'audition' | 'talent';
  id: string;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const url = shareUrl(kind, id);
  const text = title || (kind === 'audition' ? 'Audition on Crew Finder' : 'Talent on Crew Finder');
  const telegramUrl = `https://t.me/share/url?${new URLSearchParams({ url, text }).toString()}`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url);
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: text, url });
      setOpen(false);
    } catch {
      return;
    }
  };

  if (!id) return null;

  return (
    <div className={kind === 'audition' ? 'border-b border-line-soft px-5 py-3 last:border-b-0' : ''}>
      <div className="relative inline-block" ref={containerRef}>
        <button
          aria-expanded={open}
          aria-haspopup="menu"
          className="btn-secondary btn-sm"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <ShareIcon className="h-4 w-4" />
          Share
        </button>
        {open && (
          <div
            className="absolute left-0 z-20 mt-2 w-56 rounded-xl border border-line bg-white p-1.5 text-sm shadow-lg shadow-ink/5"
            role="menu"
          >
            <button
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-ink hover:bg-canvas"
              onClick={copyLink}
              role="menuitem"
              type="button"
            >
              {copied ? <CheckIcon className="h-4 w-4 text-brand-600" /> : <LinkIcon className="h-4 w-4 text-ink-muted" />}
              {copied ? 'Link copied' : 'Copy link'}
            </button>
            <a
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-ink hover:bg-canvas"
              href={telegramUrl}
              onClick={() => setOpen(false)}
              rel="noopener noreferrer"
              role="menuitem"
              target="_blank"
            >
              <PaperAirplaneIcon className="h-4 w-4 text-ink-muted" />
              Share on Telegram
            </a>
            {canNativeShare && (
              <button
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-ink hover:bg-canvas"
                onClick={nativeShare}
                role="menuitem"
                type="button"
              >
                <EllipsisHorizontalIcon className="h-4 w-4 text-ink-muted" />
                More options…
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ShareButton;
