import mongoose from 'mongoose';

export const PROJECT_TYPE = Object.freeze({
  FILM: 'FILM',
  SERIES: 'SERIES',
  COMMERCIAL: 'COMMERCIAL',
  MUSIC_VIDEO: 'MUSIC_VIDEO',
  THEATRE: 'THEATRE',
  OTHER: 'OTHER',
});

export const PROJECT_STATUS = Object.freeze({
  DEVELOPMENT: 'DEVELOPMENT',
  CASTING: 'CASTING',
  IN_PRODUCTION: 'IN_PRODUCTION',
  WRAPPED: 'WRAPPED',
});

export const DEPARTMENT = Object.freeze({
  CAST: 'CAST',
  CREW: 'CREW',
});

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      maxlength: 2000,
    },
    type: {
      type: String,
      enum: Object.values(PROJECT_TYPE),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(PROJECT_STATUS),
      default: PROJECT_STATUS.CASTING,
    },
    region: String,
    startDate: Date,
    manualMembers: [
      {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        roleTitle: { type: String, required: true, trim: true, maxlength: 120 },
        department: {
          type: String,
          enum: Object.values(DEPARTMENT),
          required: true,
        },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1 });

const ProjectModel = mongoose.model('Project', projectSchema);

export default ProjectModel;
