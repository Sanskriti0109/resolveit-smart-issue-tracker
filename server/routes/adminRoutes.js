import { Router } from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { getAnalytics } from '../controllers/issueController.js';
import { getUsers, assignIssue, updateStatus, updatePriority } from '../controllers/adminController.js';

const router = Router();
router.use(protect, adminOnly); // every admin route requires login AND admin role

router.get('/users', getUsers);
router.get('/analytics', getAnalytics);
router.patch('/issues/:id/assign', assignIssue);
router.patch('/issues/:id/status', updateStatus);
router.patch('/issues/:id/priority', updatePriority);
export default router;