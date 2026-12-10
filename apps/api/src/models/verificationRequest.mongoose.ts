import mongoose from 'mongoose';

const verificationRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, required: true, minlength: 20, maxlength: 1000 },
    links: {
      type: [String],
      validate: (value: string[]) => value.length >= 1 && value.length <= 5,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      required: true,
    },
    badge: { type: String, enum: ['VERIFIED', 'FAMOUS'] },
    adminNote: { type: String, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

verificationRequestSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

const VerificationRequestModel = mongoose.model(
  'VerificationRequest',
  verificationRequestSchema
);

export default VerificationRequestModel;
