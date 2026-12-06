import mongoose from 'mongoose';
import { STATUS } from '../constants/enums.constants.js';


const applicationSchema = new mongoose.Schema({
    auditionPostId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AuditionPost',
        required: true,
    },
    applicantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    applicationLetter: {
        type: String,
        required: true,
    }, 
    applicationStatus: {
        type: String,
        default: STATUS.PENDING,
        enum: Object.values(STATUS),
    },
    statusHistory: [{
        status: {
            type: String,
            enum: Object.values(STATUS),
            required: true,
        },
        changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        changedAt: {
            type: Date,
            default: Date.now,
        },
    }],
}, {
    timestamps: true,
})

applicationSchema.index(
    { auditionPostId: 1, applicantId: 1 },
    { unique: true }
);

const ApplicationModel = mongoose.model('Application', applicationSchema)

export default ApplicationModel
