import mongoose from 'mongoose';

export const CATEGORIES = ['Technical', 'Infrastructure', 'Software', 'Hardware', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: [true, 'Comment cannot be empty'], trim: true, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const issueSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 10, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    comments: [commentSchema],
    resolvedAt: { type: Date, default: null },
    resolutionTime: { type: Number, default: null, min: 0 }, // minutes
  },
  { timestamps: true }
);

issueSchema.index({ createdBy: 1, createdAt: -1 }); // "my issues", newest first
issueSchema.index({ status: 1, priority: 1 });      // admin filters

// Keeps status, resolvedAt and resolutionTime consistent
issueSchema.methods.setStatus = function (status) {
  if (status === this.status) return;
  if (status === 'Resolved') {
    this.resolvedAt = new Date();
    this.resolutionTime = Number(((this.resolvedAt - this.createdAt) / 60000).toFixed(2)); // minutes
  } else {
    this.resolvedAt = null; // reopened: clear, a new duration is computed next time
    this.resolutionTime = null;
  }
  this.status = status;
};
export default mongoose.model('Issue', issueSchema);