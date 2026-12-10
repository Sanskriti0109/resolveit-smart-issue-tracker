import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  createIssue, getIssues, getIssue, updateIssue, deleteIssue, addComment, getAnalytics,
} from '../controllers/issueController.js';

const router = Router();
router.use(protect); // every issue route requires login

router.get('/stats', getAnalytics); // must come before '/:id'
router.route('/').get(getIssues).post(createIssue);
router.route('/:id').get(getIssue).put(updateIssue).delete(deleteIssue);
router.post('/:id/comments', addComment);
export default router;