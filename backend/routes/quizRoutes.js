import { Router } from 'express';
import {
  createQuiz,
  listCourseQuizzes,
  getQuizDetails,
  updateQuiz,
  deleteQuiz,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  startQuizAttempt,
  submitQuizAttempt,
} from '../controllers/quizController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/courses/:courseId/quizzes', authenticate, authorize('admin', 'instructor'), createQuiz);
router.get('/courses/:courseId/quizzes', authenticate, listCourseQuizzes);
router.get('/quizzes/:id', authenticate, getQuizDetails);
router.patch('/quizzes/:id', authenticate, authorize('admin', 'instructor'), updateQuiz);
router.delete('/quizzes/:id', authenticate, authorize('admin', 'instructor'), deleteQuiz);

router.post('/quizzes/:quizId/questions', authenticate, authorize('admin', 'instructor'), addQuestion);
router.patch('/questions/:id', authenticate, authorize('admin', 'instructor'), updateQuestion);
router.delete('/questions/:id', authenticate, authorize('admin', 'instructor'), deleteQuestion);

router.post('/quizzes/:id/start', authenticate, authorize('student'), startQuizAttempt);
router.post('/quiz-attempts/:attemptId/submit', authenticate, authorize('student'), submitQuizAttempt);

export default router;
