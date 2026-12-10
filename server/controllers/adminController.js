import mongoose from 'mongoose';
import User from '../models/User.js';
import Issue, { STATUSES, PRIORITIES } from '../models/Issue.js';
import { AppError, asyncHandler, paginate, pageMeta, ISSUE_POPULATE } from '../utils/helpers.js';

export const getUsers = asyncHandler(async (req, res) => {
  const paging = paginate(req.query, 50);
  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(),
  ]);
  res.json({ success: true, data: { users, pagination: pageMeta(paging, total) } });
});

// The three admin PATCH endpoints share the same load → change → save → respond steps
const adminUpdate = (apply) =>
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.id);
    if (!issue) throw new AppError('Issue not found', 404);
    await apply(issue, req.body ?? {});
    await issue.save();
    await issue.populate(ISSUE_POPULATE);
    res.json({ success: true, data: { issue } });
  });

export const assignIssue = adminUpdate(async (issue, { assignedTo }) => {
  if (assignedTo !== null && !mongoose.isObjectIdOrHexString(assignedTo)) {
    throw new AppError('assignedTo must be a user id, or null to unassign', 400);
  }
  if (assignedTo && !(await User.exists({ _id: assignedTo }))) throw new AppError('User not found', 404);
  issue.assignedTo = assignedTo;
});

export const updateStatus = adminUpdate((issue, { status }) => {
  if (!STATUSES.includes(status)) throw new AppError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
  issue.setStatus(status); // also handles resolvedAt and resolutionTime
});

export const updatePriority = adminUpdate((issue, { priority }) => {
  if (!PRIORITIES.includes(priority)) throw new AppError(`Priority must be one of: ${PRIORITIES.join(', ')}`, 400);
  issue.priority = priority;
});