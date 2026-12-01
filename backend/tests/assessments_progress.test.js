import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import {
  User,
  Category,
  Course,
  CourseModule,
  Lesson,
  Enrollment,
  Quiz,
  Question,
  QuizAttempt,
  Assignment,
  Submission,
  Progress,
  Certificate,
} from '../models/index.js';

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
    Quiz.deleteMany({}),
    Question.deleteMany({}),
    QuizAttempt.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    Progress.deleteMany({}),
    Certificate.deleteMany({}),
  ]);
});

const loginAs = async (email, password) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.accessToken;
};

describe('Phase 4: Quizzes, Assignments, Progress & Certificates', () => {
  it('evaluates quizzes server-side without exposing answers, grades assignments, tracks progress, and issues certificates', async () => {
    const [instructor, student] = await User.create([
      { name: 'Prof. Curie', email: 'curie@lms.edu', password: 'Password123!', role: 'instructor' },
      { name: 'Student Marie', email: 'marie@lms.edu', password: 'Password123!', role: 'student' },
    ]);

    const category = await Category.create({ name: 'Physics', slug: 'physics' });
    const course = await Course.create({
      title: 'Quantum Mechanics I',
      slug: 'quantum-mechanics-1',
      description: 'Foundations of wave mechanics and operators.',
      category: category._id,
      instructor: instructor._id,
      status: 'published',
    });
    const mod = await CourseModule.create({ course: course._id, title: 'Wave Functions', order: 0 });
    const lesson = await Lesson.create({ course: course._id, module: mod._id, title: 'Schrodinger Equation', order: 0 });

    const instToken = await loginAs('curie@lms.edu', 'Password123!');
    const studToken = await loginAs('marie@lms.edu', 'Password123!');

    // Student enrolls
    await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studToken}`)
      .send({ courseId: course._id });

    // Instructor creates quiz & question
    const quizRes = await request(app)
      .post(`/api/courses/${course._id}/quizzes`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({ title: 'Midterm Quiz', durationMinutes: 15, passingMarks: 50, maxAttempts: 1, isPublished: true });
    expect(quizRes.status).toBe(201);
    const quizId = quizRes.body.data.quiz._id;

    const qRes = await request(app)
      .post(`/api/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({
        type: 'true_false',
        prompt: 'Planck constant has units of action.',
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        points: 10,
      });
    expect(qRes.status).toBe(201);
    const questionId = qRes.body.data.question._id;

    // Student starts quiz - answers must NOT be exposed
    const startRes = await request(app)
      .post(`/api/quizzes/${quizId}/start`)
      .set('Authorization', `Bearer ${studToken}`);
    expect(startRes.status).toBe(201);
    expect(startRes.body.data.questions[0].options[0].isCorrect).toBeUndefined();
    const attemptId = startRes.body.data.attempt._id;

    // Student submits quiz
    const submitQuizRes = await request(app)
      .post(`/api/quiz-attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${studToken}`)
      .send({ answers: [{ questionId, selectedOptionIndex: 0 }] });
    expect(submitQuizRes.status).toBe(200);
    expect(submitQuizRes.body.data.attempt.score).toBe(10);
    expect(submitQuizRes.body.data.attempt.passed).toBe(true);

    // Second attempt must be rejected (maxAttempts: 1)
    const secondAttempt = await request(app)
      .post(`/api/quizzes/${quizId}/start`)
      .set('Authorization', `Bearer ${studToken}`);
    expect(secondAttempt.status).toBe(400);

    // Instructor creates assignment & student submits
    const assignRes = await request(app)
      .post(`/api/courses/${course._id}/assignments`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({
        title: 'Problem Set 1',
        description: 'Solve the infinite square well.',
        maxMarks: 100,
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(assignRes.status).toBe(201);
    const assignId = assignRes.body.data.assignment._id;

    const subRes = await request(app)
      .post(`/api/assignments/${assignId}/submit`)
      .set('Authorization', `Bearer ${studToken}`)
      .send({ textContent: 'My derivation of E_n.' });
    expect(subRes.status).toBe(201);
    const submissionId = subRes.body.data.submission._id;

    // Instructor grades submission
    const gradeRes = await request(app)
      .patch(`/api/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({ marksObtained: 95, feedback: 'Rigorous and clear.' });
    expect(gradeRes.status).toBe(200);
    expect(gradeRes.body.data.submission.status).toBe('graded');

    // Student completes lesson -> 100% progress & automatic certificate issuance
    const progRes = await request(app)
      .post(`/api/progress/lessons/${lesson._id}/toggle`)
      .set('Authorization', `Bearer ${studToken}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.data.progress.completionPercentage).toBe(100);
    expect(progRes.body.data.certificateIssued).toBe(true);
    const certId = progRes.body.data.certificate.certificateId;

    // Public verification works
    const verifyRes = await request(app).get(`/api/certificates/verify/${certId}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.valid).toBe(true);
    expect(verifyRes.body.data.certificate.studentName).toBe('Student Marie');
  });
});
