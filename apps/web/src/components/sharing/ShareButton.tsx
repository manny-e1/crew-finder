import { ShareIcon } from '@heroicons/react/24/outline';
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
    <div className={kind === 'audition' ? 'border-b px-5 py-3' : ''}>
      <div className="relative inline-block" ref={containerRef}>
        <button
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <ShareIcon className="h-4" />
          Share
        </button>
        {open && (
          <div
            className="absolute left-0 z-20 mt-2 w-52 rounded-lg border bg-white py-1 text-sm shadow-lg"
            role="menu"
          >
            <button
              className="block w-full px-4 py-2 text-left hover:bg-gray-50"
              onClick={copyLink}
              role="menuitem"
              type="button"
            >
              {copied ? 'Link copied' : 'Copy link'}
            </button>
            <a
              className="block px-4 py-2 hover:bg-gray-50"
              href={telegramUrl}
              onClick={() => setOpen(false)}
              rel="noopener noreferrer"
              role="menuitem"
              target="_blank"
            >
              Share on Telegram
            </a>
            {canNativeShare && (
              <button
                className="block w-full px-4 py-2 text-left hover:bg-gray-50"
                onClick={nativeShare}
                role="menuitem"
                type="button"
              >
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
