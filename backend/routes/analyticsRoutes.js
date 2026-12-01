import { Router } from 'express';
import {
  getAdminAnalytics,
  getInstructorAnalytics,
  getStudentDashboard,
} from '../controllers/analyticsController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/admin', authenticate, authorize('admin'), getAdminAnalytics);
router.get('/instructor', authenticate, authorize('admin', 'instructor'), getInstructorAnalytics);
router.get('/student', authenticate, authorize('student'), getStudentDashboard);

export default router;
