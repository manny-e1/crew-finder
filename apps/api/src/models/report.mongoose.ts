import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      minlength: 10,
      maxlength: 1000,
    },
    decision: {
      type: String,
      enum: ['pending', 'dismissed', 'actioned'],
      default: 'pending',
      required: true,
    },
    action: {
      type: String,
      enum: ['none', 'deactivate'],
      default: 'none',
      required: true,
    },
    adminNote: {
      type: String,
      maxlength: 1000,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: Date,
  },
  {
    timestamps: true,
  }
);

const ReportModel = mongoose.model('Report', reportSchema);

export default ReportModel;
