import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const MessageModel = mongoose.model('Message', MessageSchema);
export default MessageModel;
