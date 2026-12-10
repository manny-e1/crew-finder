import MessageModel from '../models/message.mongoose.js';
import ConversationModel from '../models/conversation.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';

async function sendMessage({ conversationId, text }, senderId) {
  if (typeof text !== 'string' || !text.trim() || text.trim().length > 4000) {
    throw new ErrorResponse('Message must contain 1 to 4000 characters', 400);
  }
  const conversation = await ConversationModel.findOne({
    _id: conversationId,
    $or: [{ senderId }, { receiverId: senderId }],
  });
  if (!conversation) throw new ErrorResponse('Conversation not found', 404);
  const message = await MessageModel.create({ conversationId, text: text.trim(), senderId });
  await ConversationModel.updateOne({ _id: conversationId }, { $set: { updatedAt: new Date() } });
  return message;
}

async function retrieveMessages(conversationId, userId, { page, limit }) {
  const conversation = await ConversationModel.findOne({
    _id: conversationId,
    $or: [{ senderId: userId }, { receiverId: userId }],
  });
  if (!conversation) throw new ErrorResponse('Conversation not found', 404);

  await MessageModel.updateMany(
    { conversationId, senderId: { $ne: userId }, readAt: null },
    { $set: { readAt: new Date() } }
  );
  const filter = { conversationId };
  const [messages, total] = await Promise.all([
    MessageModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('senderId', 'id fullName role'),
    MessageModel.countDocuments(filter),
  ]);

  return {
    items: messages.reverse(),
    total,
    page,
    limit,
    pageCount: Math.ceil(total / limit),
  };
}

export { sendMessage, retrieveMessages };
