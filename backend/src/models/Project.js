const mongoose = require('mongoose');

// Allowed project statuses. Default is a fresh, not-yet-started project.
const PROJECT_STATUSES = ['not-started', 'in-progress', 'completed'];

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a project name'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    startDate: {
      type: Date,
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'not-started',
    },
    // The user who owns this project. Every query is scoped by owner,
    // so users can only ever see and modify their own projects.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Matches the list query: one user's projects, newest first.
projectSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Project', projectSchema);
module.exports.PROJECT_STATUSES = PROJECT_STATUSES;
