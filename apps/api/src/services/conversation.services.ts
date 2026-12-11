import { and, count, desc, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import { db } from '../db/index.js';
import { conversations, messages } from '../db/schema.js';
import { isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { getUser } from './user/user.services.js';

const PARTICIPANT_FIELDS = ['fullName', 'avatar', 'role'] as const;
const participantColumns = { _id: true, fullName: true, avatar: true, role: true } as const;

async function createConversation({ receiverId }, senderId) {
  if (!receiverId) throw new ErrorResponse('A receiver is required', 400);
  if (String(receiverId) === String(senderId)) {
    throw new ErrorResponse('A conversation requires another user', 400);
  }
  if (!isId(receiverId) || !(await getUser({ _id: receiverId }))) {
    throw new ErrorResponse('Receiver not found', 404);
  }
  const [existingConversation] = await db
    .select()
    .from(conversations)
    .where(
      or(
        and(eq(conversations.senderId, senderId), eq(conversations.receiverId, receiverId)),
        and(eq(conversations.senderId, receiverId), eq(conversations.receiverId, senderId))
      )
    )
    .limit(1);
  if (existingConversation) return existingConversation;
  const [conversation] = await db.insert(conversations).values({ senderId, receiverId }).returning();
  return conversation;
}

async function getConversations(userId) {
  const rows = await db.query.conversations.findMany({
    where: or(eq(conversations.senderId, userId), eq(conversations.receiverId, userId)),
    orderBy: desc(conversations.updatedAt),
    with: {
      sender: { columns: participantColumns },
      receiver: { columns: participantColumns },
    },
  });
  if (rows.length === 0) return [];

  const unread = await db
    .select({ conversationId: messages.conversationId, value: count() })
    .from(messages)
    .where(
      and(
        inArray(
          messages.conversationId,
          rows.map((row) => row._id)
        ),
        ne(messages.senderId, userId),
        isNull(messages.readAt)
      )
    )
    .groupBy(messages.conversationId);
  const unreadById = new Map(unread.map((row) => [row.conversationId, Number(row.value)]));

  return rows.map(({ sender, receiver, ...conversation }) => ({
    ...conversation,
    senderId: userJson(sender, PARTICIPANT_FIELDS),
    receiverId: userJson(receiver, PARTICIPANT_FIELDS),
    unreadCount: unreadById.get(conversation._id) ?? 0,
  }));
}

export { createConversation, getConversations };
