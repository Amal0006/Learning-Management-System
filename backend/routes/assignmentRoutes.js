import { Router } from 'express';
import {
  createAssignment,
  listCourseAssignments,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  listAssignmentSubmissions,
  gradeSubmission,
  getInstructorPendingSubmissions,
} from '../controllers/assignmentController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { uploadMaterial } from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/courses/:courseId/assignments', authenticate, listCourseAssignments);
router.post('/courses/:courseId/assignments', authenticate, authorize('admin', 'instructor'), uploadMaterial.single('file'), createAssignment);
router.patch('/assignments/:id', authenticate, authorize('admin', 'instructor'), updateAssignment);
router.delete('/assignments/:id', authenticate, authorize('admin', 'instructor'), deleteAssignment);

router.post('/assignments/:id/submit', authenticate, authorize('student'), uploadMaterial.single('file'), submitAssignment);
router.get('/assignments/:id/submissions', authenticate, authorize('admin', 'instructor'), listAssignmentSubmissions);
router.patch('/submissions/:id/grade', authenticate, authorize('admin', 'instructor'), gradeSubmission);
router.get('/submissions/instructor/pending', authenticate, authorize('admin', 'instructor'), getInstructorPendingSubmissions);

export default router;
