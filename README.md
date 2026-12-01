# Athenaeum — Full-Stack Learning Management System (LMS)

A complete, production-ready, free-tier Learning Management System built with **React + Vite**, **Node.js + Express**, **MongoDB Atlas (M0)**, and **Cloudinary**.

## Technology Stack (100% Free-Tier Compatible)
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide Icons → **Vercel (Hobby)**
- **Backend**: Node.js, Express.js, Mongoose ODM, JWT + `HttpOnly` Refresh Token Rotation, bcryptjs, Zod, Multer, PDFKit, Express Rate Limit → **Render (Free Web Service)**
- **Database**: MongoDB Atlas Free M0 Cluster (18 indexed collections)
- **File Storage**: Cloudinary Free Plan (memory-streamed uploads; zero local disk persistence)

## Role-Based Capabilities
- **Administrator**: Platform analytics dashboard, user & role management (students, instructors, admins), course & category management, platform-wide announcements.
- **Instructor**: Course builder (modules, lessons, Cloudinary materials, thumbnails), timed quiz & question authoring, assignment creation, grading queue with feedback, course discussions & analytics.
- **Student**: Course catalog with search/filter/pagination, enrollment, interactive course player, lesson progress tracking, timed quiz attempts, assignment submissions, discussions, reviews, academic calendar, internal notifications, and verifiable PDF certificates.

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, CLIENT_URL, CLOUDINARY_*
npm install
npm run seed   # Optional: creates initial Admin account & default categories
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

### 3. Run Automated Tests
```bash
cd backend
npm test
```

## REST API Overview
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/change-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Users (Admin)**: `GET /api/users`, `POST /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `DELETE /api/users/:id`, `GET /api/users/:id/activity`, `GET /api/users/instructors/list`
- **Categories & Courses**: `GET/POST/PATCH/DELETE /api/categories`, `GET/POST/PATCH/DELETE /api/courses`, `PATCH /api/courses/:id/publish`, `POST /api/courses/:id/thumbnail`
- **Curriculum & Materials**: `POST/PATCH/DELETE /api/courses/:courseId/modules`, `/api/modules/:moduleId/lessons`, `/api/lessons/:id`, `GET/POST/DELETE /api/courses/:courseId/materials`
- **Enrollments**: `POST /api/enrollments`, `POST /api/enrollments/admin`, `GET /api/enrollments/my`, `GET /api/enrollments/course/:courseId`, `DELETE /api/enrollments/:id`
- **Quizzes**: `GET/POST /api/courses/:courseId/quizzes`, `GET/PATCH/DELETE /api/quizzes/:id`, `POST /api/quizzes/:quizId/questions`, `POST /api/quizzes/:id/start`, `POST /api/quiz-attempts/:attemptId/submit`
- **Assignments**: `GET/POST /api/courses/:courseId/assignments`, `POST /api/assignments/:id/submit`, `GET /api/assignments/:id/submissions`, `PATCH /api/submissions/:id/grade`, `GET /api/submissions/instructor/pending`
- **Progress & Certificates**: `POST /api/progress/lessons/:lessonId/toggle`, `GET /api/progress/courses/:courseId`, `GET /api/certificates/my`, `GET /api/certificates/:certificateId/pdf`, `GET /api/certificates/verify/:certificateId`
- **Community & Analytics**: `/api/announcements`, `/api/notifications`, `/api/courses/:courseId/discussions`, `/api/courses/:courseId/reviews`, `/api/calendar`, `/api/analytics/admin`, `/api/analytics/instructor`, `/api/analytics/student`

## Free-Tier Deployment Guide

1. **MongoDB Atlas (M0)**: Create a free M0 cluster, create a database user, allow network access (`0.0.0.0/0` for Render dynamic IPs), and copy the connection string.
2. **Cloudinary**: Create a free account and copy `Cloud Name`, `API Key`, and `API Secret`. (Enable PDF/ZIP delivery in Security settings if uploading PDFs.)
3. **Render (Backend)**:
   - Create a **New Web Service** connected to your GitHub repo (`main` branch).
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**: Set `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL` (your Vercel URL), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NODE_ENV=production`.
4. **Vercel (Frontend)**:
   - Import your GitHub repo (`main` branch).
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
   - `frontend/vercel.json` is preconfigured for React Router SPA rewrites.
