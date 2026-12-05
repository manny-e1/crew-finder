import ConversationModel from '../models/conversation.mongoose.js';
import MessageModel from '../models/message.mongoose.js';
import UserModel from '../models/user.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';

async function createConversation({ receiverId }, senderId) {
  if (!receiverId) throw new ErrorResponse('A receiver is required', 400);
  if (receiverId.toString() === senderId.toString()) {
    throw new ErrorResponse('A conversation requires another user', 400);
  }
  if (!(await UserModel.exists({ _id: receiverId }))) {
    throw new ErrorResponse('Receiver not found', 404);
  }
  const existingConversation = await ConversationModel.findOne({
    $or: [
      { senderId, receiverId },
      { senderId: receiverId, receiverId: senderId },
    ],
  });
  if (existingConversation) return existingConversation;
  return ConversationModel.create({ senderId, receiverId });
}

async function getConversations(userId) {
  const conversations = await ConversationModel.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
  })
    .sort({ updatedAt: -1 })
    .populate('senderId', 'id fullName avatar role')
    .populate('receiverId', 'id fullName avatar role');

  return Promise.all(
    conversations.map(async (conversation) => ({
      ...conversation.toObject(),
      unreadCount: await MessageModel.countDocuments({
        conversationId: conversation._id,
        senderId: { $ne: userId },
        readAt: null,
      }),
    }))
  );
}

export { createConversation, getConversations };
