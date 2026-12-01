import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { User } from '../models/User.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe('Phase 2: Auth & User Management', () => {
  it('registers a student, hashes password, and prevents duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie']).toBeDefined();

    const dbUser = await User.findOne({ email: 'ada@example.com' }).select('+password');
    expect(dbUser.password).not.toBe('Password123!');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Ada 2',
      email: 'ada@example.com',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);
  });

  it('logs in, rotates refresh token, detects reuse, and logs out', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Password123!',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    const cookie1 = loginRes.headers['set-cookie'][0];

    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookie1);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    const cookie2 = refreshRes.headers['set-cookie'][0];

    // Reusing old token must fail with 401
    const reuseRes = await request(app).post('/api/auth/refresh').set('Cookie', cookie1);
    expect(reuseRes.status).toBe(401);

    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', cookie2);
    expect(logoutRes.status).toBe(200);
  });

  it('supports forgot-password and reset-password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alan Turing',
      email: 'alan@example.com',
      password: 'Password123!',
    });

    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'alan@example.com',
    });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: forgotRes.body.resetToken,
      newPassword: 'NewPassword456!',
    });
    expect(resetRes.status).toBe(200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alan@example.com',
      password: 'NewPassword456!',
    });
    expect(loginRes.status).toBe(200);
  });

  it('enforces RBAC on /api/users for admin vs student', async () => {
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    const studentRes = await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: 'student@example.com',
      password: 'Password123!',
    });
    const studentToken = studentRes.body.data.accessToken;

    const forbidden = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbidden.status).toBe(403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: admin.email,
      password: 'Password123!',
    });
    const adminToken = adminLogin.body.data.accessToken;

    const createInst = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Prof. Feynman',
        email: 'feynman@example.com',
        password: 'Password123!',
        role: 'instructor',
        department: 'Physics',
      });
    expect(createInst.status).toBe(201);
    expect(createInst.body.data.user.role).toBe('instructor');

    const listRes = await request(app)
      .get('/api/users?role=instructor')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.users.length).toBe(1);
  });
});
