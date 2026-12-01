import { Router } from 'express';
import {
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listDiscussions,
  createDiscussion,
  replyToDiscussion,
  moderateDiscussion,
  toggleDiscussionLike,
  listCourseReviews,
  upsertCourseReview,
  getAcademicCalendar,
} from '../controllers/communityController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// Public course reviews read
router.get('/courses/:courseId/reviews', listCourseReviews);

// Authenticated routes
router.get('/announcements', authenticate, listAnnouncements);
router.post('/announcements', authenticate, authorize('admin', 'instructor'), createAnnouncement);
router.delete('/announcements/:id', authenticate, authorize('admin', 'instructor'), deleteAnnouncement);

router.get('/notifications', authenticate, listMyNotifications);
router.patch('/notifications/read-all', authenticate, markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

router.get('/courses/:courseId/discussions', authenticate, listDiscussions);
router.post('/courses/:courseId/discussions', authenticate, createDiscussion);
router.post('/discussions/:id/replies', authenticate, replyToDiscussion);
router.post('/discussions/:id/like', authenticate, toggleDiscussionLike);
router.patch('/discussions/:id/moderate', authenticate, authorize('admin', 'instructor'), moderateDiscussion);

router.post('/courses/:courseId/reviews', authenticate, authorize('student'), upsertCourseReview);

router.get('/calendar', authenticate, getAcademicCalendar);

export default router;
