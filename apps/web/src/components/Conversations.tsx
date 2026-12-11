import { format } from 'timeago.js';
import type { IConversation } from '../services/messagingService';
import type { IUser } from '../services/userService';

function Conversations({ conversation, currentUser }: { conversation: IConversation; currentUser: Pick<IUser, '_id'> }) {
  const otherUser =
    conversation.senderId?._id === currentUser?._id
      ? conversation.receiverId
      : conversation.senderId;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      {otherUser?.avatar ? (
        <img alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" src={otherUser.avatar} />
      ) : (
        <span className="avatar h-10 w-10 text-sm">
          {otherUser?.fullName?.charAt(0)?.toUpperCase() || '?'}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm ${hasUnread ? 'font-semibold text-ink' : 'font-medium text-ink'}`}>
          {otherUser?.fullName || 'Crew member'}
        </p>
        <p className={`truncate text-xs ${hasUnread ? 'text-ink-soft' : 'text-ink-muted'}`}>
          {hasUnread
            ? `${conversation.unreadCount} new ${conversation.unreadCount === 1 ? 'message' : 'messages'}`
            : conversation.updatedAt
              ? `Active ${format(conversation.updatedAt)}`
              : 'No new messages'}
        </p>
      </div>
      {hasUnread && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-medium text-white">
          {conversation.unreadCount}
        </span>
      )}
    </div>
  );
}

export default Conversations;
