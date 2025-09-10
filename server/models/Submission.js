const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema(
  {
    patientName: String,
    email: String,
    patientId: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    notes: String,

    originalImageUrl: [String],
    annotatedImageUrl: [String],
    annotationJson: [Object],

    reportUrl: String,

    status: {
      type: String,
      enum: ['uploaded', 'annotated', 'reported'],
      default: 'uploaded'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Submission', SubmissionSchema);