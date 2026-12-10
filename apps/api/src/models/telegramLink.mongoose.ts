import mongoose from 'mongoose';

const telegramLinkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  chatId: {
    type: String,
    required: true,
    unique: true,
  },
  linkedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

const TelegramLinkModel = mongoose.model('TelegramLink', telegramLinkSchema);

export default TelegramLinkModel;
