import Issue, { STATUSES, PRIORITIES } from '../models/Issue.js';
import { AppError, asyncHandler, pick, escapeRegex, paginate, pageMeta, ISSUE_POPULATE } from '../utils/helpers.js';

const EDITABLE = ['title', 'description', 'category', 'priority']; // all a regular user may set
const isAdmin = (user) => user.role === 'admin';
const isCreator = (issue, user) => String(issue.createdBy) === String(user._id);

// Regular users can only see issues they reported or that are assigned to them
const visibleTo = (user) =>
  isAdmin(user) ? {} : { $or: [{ createdBy: user._id }, { assignedTo: user._id }] };

async function getAccessibleIssue(req) {
  const issue = await Issue.findById(req.params.id);
  if (!issue) throw new AppError('Issue not found', 404);
  const uid = String(req.user._id);
  if (!isAdmin(req.user) && String(issue.createdBy) !== uid && String(issue.assignedTo) !== uid) {
    throw new AppError('You do not have access to this issue', 403);
  }
  return issue;
}

export const createIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.create({ ...pick(req.body ?? {}, EDITABLE), createdBy: req.user._id });
  res.status(201).json({ success: true, data: { issue } });
});

export const getIssues = asyncHandler(async (req, res) => {
  const filter = visibleTo(req.user);
  for (const key of ['status', 'priority', 'category']) {
    if (typeof req.query[key] === 'string' && req.query[key]) filter[key] = req.query[key];
  }
  const { search } = req.query;
  if (typeof search === 'string' && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const paging = paginate(req.query);
  const [issues, total] = await Promise.all([
    Issue.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).populate(ISSUE_POPULATE),
    Issue.countDocuments(filter),
  ]);
  res.json({ success: true, data: { issues, pagination: pageMeta(paging, total) } });
});

export const getIssue = asyncHandler(async (req, res) => {
  const issue = await getAccessibleIssue(req);
  await issue.populate([...ISSUE_POPULATE, { path: 'comments.author', select: 'name' }]);
  res.json({ success: true, data: { issue } });
});

export const updateIssue = asyncHandler(async (req, res) => {
  const issue = await getAccessibleIssue(req);
  if (!isCreator(issue, req.user)) throw new AppError('Only the reporter can edit this issue', 403);
  if (issue.status !== 'Open') throw new AppError('Only open issues can be edited', 403);
  issue.set(pick(req.body ?? {}, EDITABLE));
  await issue.save();
  res.json({ success: true, data: { issue } });
});

export const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await getAccessibleIssue(req);
  const ownerMayDelete = isCreator(issue, req.user) && issue.status === 'Open';
  if (!isAdmin(req.user) && !ownerMayDelete) throw new AppError('You cannot delete this issue', 403);
  await issue.deleteOne();
  res.json({ success: true, message: 'Issue deleted' });
});

export const addComment = asyncHandler(async (req, res) => {
  const issue = await getAccessibleIssue(req);
  issue.comments.push({ author: req.user._id, message: req.body?.message });
  await issue.save();
  await issue.populate('comments.author', 'name');
  res.status(201).json({ success: true, data: { comment: issue.comments[issue.comments.length - 1] } });
});

// Admins see totals for everything; users see totals for their own issues
export const getAnalytics = asyncHandler(async (req, res) => {
  const scope = visibleTo(req.user);
  const [[agg], recent] = await Promise.all([
    Issue.aggregate([
      { $match: scope },
      {
        $facet: {
          total: [{ $count: 'n' }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          avg: [
            { $match: { status: 'Resolved', resolutionTime: { $ne: null } } },
            { $group: { _id: null, avg: { $avg: '$resolutionTime' } } },
          ],
        },
      },
    ]),
    Issue.find(scope).sort({ createdAt: -1 }).limit(5).populate('createdBy', 'name'),
  ]);

  // Make sure every status/priority appears, even with 0, so charts are complete
  const toMap = (rows, keys) => Object.fromEntries(keys.map((k) => [k, rows.find((r) => r._id === k)?.count ?? 0]));
  const byStatus = toMap(agg.byStatus, STATUSES);
  const byPriority = toMap(agg.byPriority, PRIORITIES);

  res.json({
    success: true,
    data: {
      total: agg.total[0]?.n ?? 0,
      open: byStatus.Open,
      inProgress: byStatus['In Progress'],
      resolved: byStatus.Resolved,
      critical: byPriority.Critical,
      avgResolutionTime: Number((agg.avg[0]?.avg ?? 0).toFixed(2)), // minutes
      byStatus,
      byPriority,
      recent,
    },
  });
});