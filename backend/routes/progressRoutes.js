import { Router } from 'express';
import {
  toggleLessonCompletion,
  getCourseProgress,
  getMyCertificates,
  claimCertificate,
  verifyCertificate,
  downloadCertificatePdf,
} from '../controllers/progressController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/certificates/verify/:certificateId', verifyCertificate);

router.post('/progress/lessons/:lessonId/toggle', authenticate, authorize('student'), toggleLessonCompletion);
router.get('/progress/courses/:courseId', authenticate, getCourseProgress);

router.get('/certificates/my', authenticate, authorize('student'), getMyCertificates);
router.post('/certificates/courses/:courseId/claim', authenticate, authorize('student'), claimCertificate);
router.get('/certificates/:certificateId/pdf', authenticate, downloadCertificatePdf);

export default router;
