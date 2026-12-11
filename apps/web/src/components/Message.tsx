import { format } from 'timeago.js';
import { IMessage } from '../services/messagingService';

function Message({ message, own }: { message: IMessage; own: boolean }) {
  const senderName = message.senderId?.fullName || 'Crew member';
  const initials = senderName.charAt(0).toUpperCase();

  return (
    <div className={`my-3 flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'}`}>
      {!own && <span className="avatar h-8 w-8 text-xs">{initials}</span>}
      <div className={`flex max-w-[80%] flex-col sm:max-w-md ${own ? 'items-end' : 'items-start'}`}>
        <p
          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            own
              ? 'rounded-br-md bg-brand-600 text-white'
              : 'rounded-bl-md border border-line bg-white text-ink'
          }`}
        >
          {message.text}
        </p>
        <p className="mt-1 px-1 text-xs text-ink-muted">{format(message.createdAt)}</p>
      </div>
    </div>
  );
}

export default Message;
