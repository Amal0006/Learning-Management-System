import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, BookOpen, ShieldCheck, Award, ArrowRight, Clock, BarChart } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHome } from '../components/ProtectedRoute.jsx';
import { WakeupBanner } from '../components/WakeupBanner.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api
      .get('/courses?limit=3')
      .then((res) => setFeatured(res.data?.data?.courses || []))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0F1E36] flex flex-col">
      <WakeupBanner />
      <header className="border-b border-[#E5E0D8] bg-white/85 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F1E36] text-[#FAF8F4] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-editorial text-2xl tracking-tight">Athenaeum</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium">
            <Link to="/courses" className="text-[#5B6472] hover:text-[#0F1E36] transition-colors">
              Course Catalog
            </Link>
            <Link to="/verify-certificate" className="hidden sm:inline text-[#5B6472] hover:text-[#0F1E36] transition-colors">
              Verify Certificate
            </Link>
            {user ? (
              <Link
                to={getRoleHome(user.role)}
                className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white hover:bg-[#1E3356] transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-[#0F1E36] hover:text-[#1D4ED8] transition-colors">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-6 py-20 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2EFE9] border border-[#E5E0D8] text-xs font-medium text-[#1E3356] mb-6">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Modern Academic Learning Management System
            </span>
            <h1 className="text-5xl md:text-6xl font-editorial leading-[1.06] mb-6">
              Structured scholarship, built for measurable mastery.
            </h1>
            <p className="text-lg text-[#5B6472] leading-relaxed mb-9">
              A full-stack educational platform uniting curriculum authoring, timed assessments,
              assignment grading, live discussions, and verifiable PDF certificates.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F1E36] text-white font-medium hover:bg-[#1E3356] transition-colors"
              >
                Browse Courses <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-[#E5E0D8] text-[#0F1E36] font-medium hover:bg-[#F2EFE9] transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                Enroll as Student
              </Link>
            </div>
          </div>
        </section>

        <section className="border-y border-[#E5E0D8] bg-white/60 py-14">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-luxury p-6">
              <BookOpen className="w-6 h-6 text-[#1D4ED8] mb-3" />
              <h3 className="font-semibold text-lg mb-1">Hierarchical Curricula</h3>
              <p className="text-sm text-[#5B6472]">
                Courses organized into modules, lessons, and cloud-hosted study materials with real-time completion tracking.
              </p>
            </div>
            <div className="card-luxury p-6">
              <BarChart className="w-6 h-6 text-[#1D4ED8] mb-3" />
              <h3 className="font-semibold text-lg mb-1">Rigorous Assessments</h3>
              <p className="text-sm text-[#5B6472]">
                Server-validated timed quizzes with attempt limits alongside deadline-aware assignments and instructor feedback.
              </p>
            </div>
            <div className="card-luxury p-6">
              <Award className="w-6 h-6 text-[#1D4ED8] mb-3" />
              <h3 className="font-semibold text-lg mb-1">Verified Credentials</h3>
              <p className="text-sm text-[#5B6472]">
                Automatic eligibility checks issue unique, publicly verifiable PDF certificates upon 100% completion.
              </p>
            </div>
          </div>
        </section>

        {featured.length > 0 && (
          <section className="max-w-7xl mx-auto px-6 py-16">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-3xl font-editorial">Featured Courses</h2>
                <p className="text-sm text-[#5B6472] mt-1">Explore published courses across disciplines</p>
              </div>
              <Link to="/courses" className="text-sm font-medium text-[#1D4ED8] hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featured.map((course) => (
                <Link key={course._id} to={`/courses/${course._id}`} className="card-luxury overflow-hidden flex flex-col">
                  <div className="h-44 bg-[#F2EFE9] flex items-center justify-center overflow-hidden">
                    {course.thumbnail?.url ? (
                      <img src={course.thumbnail.url} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <BookOpen className="w-10 h-10 text-[#5B6472]/50" />
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                      {course.category?.name || 'General'}
                    </span>
                    <h3 className="font-semibold text-lg mt-1 mb-2 line-clamp-2">{course.title}</h3>
                    <p className="text-sm text-[#5B6472] line-clamp-2 mb-4 flex-1">{course.description}</p>
                    <div className="flex items-center justify-between text-xs text-[#5B6472] pt-3 border-t border-[#E5E0D8]">
                      <span className="capitalize">{course.difficulty}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {course.durationHours}h
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[#E5E0D8] py-8 text-center text-xs text-[#5B6472]">
        Athenaeum LMS — Built with React, Express, MongoDB & Cloudinary
      </footer>
    </div>
  );
}
