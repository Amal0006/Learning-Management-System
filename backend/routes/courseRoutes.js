import { Router } from 'express';
import {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  togglePublishCourse,
  uploadCourseThumbnail,
  deleteCourse,
} from '../controllers/courseController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { createCourseSchema, updateCourseSchema } from '../validation/courseValidation.js';

const router = Router();

router.get('/', optionalAuth, listCourses);
router.get('/:id', optionalAuth, getCourseById);

router.use(authenticate);

router.post('/', authorize('admin', 'instructor'), validate(createCourseSchema), createCourse);
router.patch('/:id', authorize('admin', 'instructor'), validate(updateCourseSchema), updateCourse);
router.patch('/:id/publish', authorize('admin', 'instructor'), togglePublishCourse);
router.post('/:id/thumbnail', authorize('admin', 'instructor'), uploadImage.single('thumbnail'), uploadCourseThumbnail);
router.delete('/:id', authorize('admin', 'instructor'), deleteCourse);

export default router;
