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
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    comments: [commentSchema],
    resolvedAt: { type: Date, default: null },
    resolutionTime: { type: Number, default: null }, // minutes
  },
  { timestamps: true }
);

issueSchema.index({ createdBy: 1, createdAt: -1 }); // "my issues", newest first
issueSchema.index({ status: 1, priority: 1 });      // admin filters
issueSchema.index({ title: 'text' });               // title search

export default mongoose.model('Issue', issueSchema);