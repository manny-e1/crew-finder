import { and, count, desc, eq, isNull, ne, or } from 'drizzle-orm';
import { db } from '../db/index.js';
import { conversations, messages } from '../db/schema.js';
import { isId, userJson } from '../db/shape.js';
import { ErrorResponse } from '../utils/errorResponse.js';

const SENDER_FIELDS = ['fullName', 'role'] as const;

async function findParticipantConversation(conversationId: unknown, userId: string) {
  if (!isId(conversationId)) return null;
  const [conversation] = await db
    .select({ _id: conversations._id })
    .from(conversations)
    .where(
      and(
        eq(conversations._id, conversationId),
        or(eq(conversations.senderId, userId), eq(conversations.receiverId, userId))
      )
    )
    .limit(1);
  return conversation ?? null;
}

async function sendMessage({ conversationId, text }, senderId) {
  if (typeof text !== 'string' || !text.trim() || text.trim().length > 4000) {
    throw new ErrorResponse('Message must contain 1 to 4000 characters', 400);
  }
  const conversation = await findParticipantConversation(conversationId, senderId);
  if (!conversation) throw new ErrorResponse('Conversation not found', 404);
  return db.transaction(async (tx) => {
    const [message] = await tx
      .insert(messages)
      .values({ conversationId: conversation._id, text: text.trim(), senderId })
      .returning();
    await tx
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations._id, conversation._id));
    return message;
  });
}

async function retrieveMessages(conversationId, userId, { page, limit }) {
  const conversation = await findParticipantConversation(conversationId, userId);
  if (!conversation) throw new ErrorResponse('Conversation not found', 404);

  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.conversationId, conversation._id),
        ne(messages.senderId, userId),
        isNull(messages.readAt)
      )
    );
  const filter = eq(messages.conversationId, conversation._id);
  const [rows, [{ value: total }]] = await Promise.all([
    db.query.messages.findMany({
      where: filter,
      orderBy: [desc(messages.createdAt), desc(messages._id)],
      offset: (page - 1) * limit,
      limit,
      with: { sender: { columns: { _id: true, fullName: true, role: true } } },
    }),
    db.select({ value: count() }).from(messages).where(filter),
  ]);

  return {
    items: rows.reverse().map(({ sender, ...message }) => ({
      ...message,
      senderId: userJson(sender, SENDER_FIELDS),
    })),
    total,
    page,
    limit,
    pageCount: Math.ceil(total / limit),
  };
}

export { sendMessage, retrieveMessages };
