import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { User, Category, Course, CourseModule, Lesson, Enrollment } from '../models/index.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Course.deleteMany({}),
    CourseModule.deleteMany({}),
    Lesson.deleteMany({}),
    Enrollment.deleteMany({}),
  ]);
});

const loginAs = async (email, password) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.accessToken;
};

describe('Phase 3: Courses, Curriculum & Enrollments', () => {
  it('supports category creation, course builder, publish, enrollment, and access control', async () => {
    await User.create([
      { name: 'Admin', email: 'admin@lms.edu', password: 'Password123!', role: 'admin' },
      { name: 'Prof. Euler', email: 'euler@lms.edu', password: 'Password123!', role: 'instructor' },
      { name: 'Prof. Gauss', email: 'gauss@lms.edu', password: 'Password123!', role: 'instructor' },
      { name: 'Student', email: 'student@lms.edu', password: 'Password123!', role: 'student' },
    ]);

    const adminToken = await loginAs('admin@lms.edu', 'Password123!');
    const eulerToken = await loginAs('euler@lms.edu', 'Password123!');
    const gaussToken = await loginAs('gauss@lms.edu', 'Password123!');
    const studentToken = await loginAs('student@lms.edu', 'Password123!');

    // Admin creates category
    const catRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Mathematics', description: 'Pure and applied mathematics' });
    expect(catRes.status).toBe(201);
    const categoryId = catRes.body.data.category._id;

    // Instructor creates course
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${eulerToken}`)
      .send({
        title: 'Graph Theory Foundations',
        description: 'A rigorous introduction to vertices, edges, and planar graphs.',
        category: categoryId,
        difficulty: 'intermediate',
        durationHours: 12,
        objectives: ['Understand Eulerian circuits', 'Prove planarity bounds'],
      });
    expect(courseRes.status).toBe(201);
    const courseId = courseRes.body.data.course._id;

    // Another instructor cannot edit Euler's course
    const forbiddenEdit = await request(app)
      .patch(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${gaussToken}`)
      .send({ title: 'Hijacked Course' });
    expect(forbiddenEdit.status).toBe(403);

    // Add module & lesson
    const modRes = await request(app)
      .post(`/api/courses/${courseId}/modules`)
      .set('Authorization', `Bearer ${eulerToken}`)
      .send({ title: 'Module 1: Bridges of Konigsberg' });
    expect(modRes.status).toBe(201);

    const lessonRes = await request(app)
      .post(`/api/modules/${modRes.body.data.module._id}/lessons`)
      .set('Authorization', `Bearer ${eulerToken}`)
      .send({ title: 'Eulerian Paths', content: 'Full lecture notes here...', isPreview: false });
    expect(lessonRes.status).toBe(201);
    const lessonId = lessonRes.body.data.lesson._id;

    // Student cannot enroll in draft course
    const draftEnroll = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId });
    expect(draftEnroll.status).toBe(400);

    // Publish course
    const pubRes = await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${eulerToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.course.status).toBe('published');

    // Non-enrolled student cannot read non-preview lesson
    const lockedLesson = await request(app)
      .get(`/api/lessons/${lessonId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(lockedLesson.status).toBe(403);

    // Student enrolls
    const enrollRes = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId });
    expect(enrollRes.status).toBe(201);

    // Duplicate enrollment rejected
    const dupEnroll = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId });
    expect(dupEnroll.status).toBe(409);

    // Enrolled student can now read lesson
    const unlockedLesson = await request(app)
      .get(`/api/lessons/${lessonId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(unlockedLesson.status).toBe(200);
    expect(unlockedLesson.body.data.lesson.content).toBe('Full lecture notes here...');
  });
});
