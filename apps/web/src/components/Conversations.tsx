import type { IConversation } from '../services/messagingService';
import type { IUser } from '../services/userService';

function Conversations({ conversation, currentUser }: { conversation: IConversation; currentUser: Pick<IUser, '_id'> }) {
  const otherUser =
    conversation.senderId?._id === currentUser?._id
      ? conversation.receiverId
      : conversation.senderId;

  return (
    <div className="flex items-center space-x-3 p-2.5 hover:bg-gray-200">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-medium text-indigo-700">
        {otherUser?.fullName?.charAt(0)?.toUpperCase() || '?'}
      </div>
      <span className="min-w-0 flex-1 truncate">{otherUser?.fullName || 'Crew member'}</span>
      {conversation.unreadCount > 0 && (
        <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs text-white">
          {conversation.unreadCount}
        </span>
      )}
    </div>
  );
}

export default Conversations;
