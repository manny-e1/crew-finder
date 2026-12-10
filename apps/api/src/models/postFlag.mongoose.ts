import mongoose from 'mongoose';

const postFlagSchema = new mongoose.Schema(
  {
    auditionPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditionPost',
      required: true,
      unique: true,
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    signals: [
      {
        _id: false,
        code: { type: String, required: true },
        severity: { type: String, enum: ['high', 'medium'], required: true },
        excerpt: { type: String, required: true },
      },
    ],
    contentHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['open', 'dismissed', 'actioned'],
      default: 'open',
      required: true,
    },
    action: {
      type: String,
      enum: ['none', 'close_post', 'delete_post'],
      default: 'none',
      required: true,
    },
    adminNote: { type: String, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

const PostFlagModel = mongoose.model('PostFlag', postFlagSchema);

export default PostFlagModel;
