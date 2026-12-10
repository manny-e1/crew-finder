import mongoose from 'mongoose';

export const MEDIA_KIND = Object.freeze({
  REEL: 'REEL',
  VOICE: 'VOICE',
  SELF_TAPE: 'SELF_TAPE',
});

const mediaAssetSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    kind: {
      type: String,
      enum: Object.values(MEDIA_KIND),
      required: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
    },
    title: { type: String, maxlength: 80 },
    url: { type: String, required: true },
    thumbnailUrl: String,
    publicId: { type: String, required: true },
    durationSec: Number,
    bytes: Number,
    format: String,
  },
  { timestamps: true }
);

mediaAssetSchema.index({ owner: 1, kind: 1 });
mediaAssetSchema.index(
  { application: 1 },
  { unique: true, partialFilterExpression: { kind: MEDIA_KIND.SELF_TAPE } }
);

const MediaAssetModel = mongoose.model('MediaAsset', mediaAssetSchema);

export default MediaAssetModel;
