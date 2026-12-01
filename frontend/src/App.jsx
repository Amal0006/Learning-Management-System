import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const CourseCatalogPage = lazy(() => import('./pages/CourseCatalogPage.jsx'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage.jsx'));
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx'));
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'));

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard.jsx'));
const MyCoursesPage = lazy(() => import('./pages/student/MyCoursesPage.jsx'));
const CoursePlayerPage = lazy(() => import('./pages/student/CoursePlayerPage.jsx'));
const CertificatesPage = lazy(() => import('./pages/student/CertificatesPage.jsx'));

const InstructorDashboard = lazy(() => import('./pages/instructor/InstructorDashboard.jsx'));
const InstructorCoursesPage = lazy(() => import('./pages/instructor/InstructorCoursesPage.jsx'));
const CourseBuilderPage = lazy(() => import('./pages/instructor/CourseBuilderPage.jsx'));
const GradingQueuePage = lazy(() => import('./pages/instructor/GradingQueuePage.jsx'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const AdminCoursesPage = lazy(() => import('./pages/admin/AdminCoursesPage.jsx'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage.jsx'));
const AdminAnnouncementsPage = lazy(() => import('./pages/admin/AdminAnnouncementsPage.jsx'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4]">
      <div className="w-8 h-8 border-2 border-[#1D4ED8] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/courses" element={<CourseCatalogPage />} />
          <Route path="/courses/:id" element={<CourseDetailPage />} />
          <Route path="/verify-certificate" element={<VerifyCertificatePage />} />

          {/* Authenticated Shared */}
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />

          {/* Student */}
          <Route path="/student" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/my-courses" element={<ProtectedRoute roles={['student']}><MyCoursesPage /></ProtectedRoute>} />
          <Route path="/student/courses/:id/learn" element={<ProtectedRoute roles={['student']}><CoursePlayerPage /></ProtectedRoute>} />
          <Route path="/student/certificates" element={<ProtectedRoute roles={['student']}><CertificatesPage /></ProtectedRoute>} />

          {/* Instructor */}
          <Route path="/instructor" element={<ProtectedRoute roles={['instructor', 'admin']}><InstructorDashboard /></ProtectedRoute>} />
          <Route path="/instructor/courses" element={<ProtectedRoute roles={['instructor', 'admin']}><InstructorCoursesPage /></ProtectedRoute>} />
          <Route path="/instructor/courses/new" element={<ProtectedRoute roles={['instructor', 'admin']}><CourseBuilderPage /></ProtectedRoute>} />
          <Route path="/instructor/courses/:id/edit" element={<ProtectedRoute roles={['instructor', 'admin']}><CourseBuilderPage /></ProtectedRoute>} />
          <Route path="/instructor/grading" element={<ProtectedRoute roles={['instructor', 'admin']}><GradingQueuePage /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
          <Route path="/admin/courses" element={<ProtectedRoute roles={['admin']}><AdminCoursesPage /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute roles={['admin']}><AdminCategoriesPage /></ProtectedRoute>} />
          <Route path="/admin/announcements" element={<ProtectedRoute roles={['admin']}><AdminAnnouncementsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
