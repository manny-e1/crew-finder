import { format } from 'timeago.js';
import { IMessage } from '../services/messagingService';

function Message({ message, own }: { message: IMessage; own: boolean }) {
  const senderName = message.senderId?.fullName || 'Crew member';
  const initials = senderName.charAt(0).toUpperCase();

  return (
    <div className={`my-3 flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'}`}>
      {!own && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-700">
          {initials}
        </div>
      )}
      <div className={own ? 'text-right' : 'text-left'}>
        <p className={`max-w-md whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm ${own ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
          {message.text}
        </p>
        <p className="mt-1 text-xs text-gray-500">{format(message.createdAt)}</p>
      </div>
    </div>
  );
}

export default Message;
