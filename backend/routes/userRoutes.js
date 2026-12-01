import { Router } from 'express';
import {
  listUsers,
  listInstructors,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  getUserActivity,
} from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { adminCreateUserSchema, adminUpdateUserSchema } from '../validation/userValidation.js';

const router = Router();

router.get('/instructors/list', listInstructors);

router.use(authenticate);

router.get('/', authorize('admin'), listUsers);
router.post('/', authorize('admin'), validate(adminCreateUserSchema), createUser);
router.get('/:id', getUserById);
router.get('/:id/activity', getUserActivity);
router.patch('/:id', authorize('admin'), validate(adminUpdateUserSchema), updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

export default router;
