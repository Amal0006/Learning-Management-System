import { Router } from 'express';
import {
  enrollInCourse,
  adminEnrollStudent,
  getMyEnrollments,
  getCourseEnrollments,
  removeEnrollment,
} from '../controllers/enrollmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.post('/', authorize('student'), enrollInCourse);
router.post('/admin', authorize('admin'), adminEnrollStudent);
router.get('/my', authorize('student'), getMyEnrollments);
router.get('/course/:courseId', authorize('admin', 'instructor'), getCourseEnrollments);
router.delete('/:id', removeEnrollment);

export default router;
