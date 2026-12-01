import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import * as models from '../models/index.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { launchTimeout: 30000 } });
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Phase 1: Core Architecture & Schemas', () => {
  it('GET /api/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('registers all 18 required Mongoose models', () => {
    const expectedModels = [
      'User',
      'Category',
      'Course',
      'CourseModule',
      'Lesson',
      'LearningMaterial',
      'Enrollment',
      'Quiz',
      'Question',
      'QuizAttempt',
      'Assignment',
      'Submission',
      'Progress',
      'Certificate',
      'Announcement',
      'Notification',
      'Discussion',
      'Review',
    ];
    for (const name of expectedModels) {
      expect(models[name]).toBeDefined();
      expect(mongoose.models[name]).toBeDefined();
    }
  });
});
