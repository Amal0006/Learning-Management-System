import { Router } from 'express';
import {
  createModule,
  updateModule,
  deleteModule,
  createLesson,
  getLessonById,
  updateLesson,
  deleteLesson,
  listCourseMaterials,
  createLearningMaterial,
  deleteLearningMaterial,
} from '../controllers/curriculumController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { uploadMaterial } from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/lessons/:id', optionalAuth, getLessonById);

// Modules
router.post('/courses/:courseId/modules', authenticate, authorize('admin', 'instructor'), createModule);
router.patch('/modules/:id', authenticate, authorize('admin', 'instructor'), updateModule);
router.delete('/modules/:id', authenticate, authorize('admin', 'instructor'), deleteModule);

// Lessons
router.post('/modules/:moduleId/lessons', authenticate, authorize('admin', 'instructor'), createLesson);
router.patch('/lessons/:id', authenticate, authorize('admin', 'instructor'), updateLesson);
router.delete('/lessons/:id', authenticate, authorize('admin', 'instructor'), deleteLesson);

// Materials
router.get('/courses/:courseId/materials', authenticate, listCourseMaterials);
router.post('/courses/:courseId/materials', authenticate, authorize('admin', 'instructor'), uploadMaterial.single('file'), createLearningMaterial);
router.delete('/materials/:id', authenticate, authorize('admin', 'instructor'), deleteLearningMaterial);

export default router;
