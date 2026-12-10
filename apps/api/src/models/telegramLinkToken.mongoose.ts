import mongoose from 'mongoose';

const telegramLinkTokenSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
});

telegramLinkTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const TelegramLinkTokenModel = mongoose.model(
  'TelegramLinkToken',
  telegramLinkTokenSchema
);

export default TelegramLinkTokenModel;
