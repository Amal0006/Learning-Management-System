import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { BookOpen, Clock, CheckCircle2, Lock, PlayCircle, Star, ArrowLeft } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BackButton } from '../components/BackButton.jsx';
import { ShareButton } from '../components/ShareButton.jsx';
import { ScrollToTopButton } from '../components/ScrollToTopButton.jsx';

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');

  const loadCourse = () => {
    setLoading(true);
    Promise.all([api.get(`/courses/${id}`), api.get(`/courses/${id}/reviews`)])
      .then(([courseRes, revRes]) => {
        setData(courseRes.data.data);
        setReviews(revRes.data?.data?.reviews || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'Course not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourse();
  }, [id]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    setEnrolling(true);
    setError('');
    try {
      await api.post('/enrollments', { courseId: id });
      navigate(`/student/courses/${id}/learn`);
    } catch (err) {
      setError(err.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#FAF8F4] p-12 text-center text-[#5B6472]">Loading course...</div>;
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] p-12 text-center">
        <p className="text-red-700 mb-4">{error || 'Course not found'}</p>
        <Link to="/courses" className="text-[#1D4ED8] hover:underline">Back to Catalog</Link>
      </div>
    );
  }

  const { course, curriculum, isEnrolled, canViewFullContent } = data;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0F1E36]">
      <div className="bg-[#0F1E36] text-[#FAF8F4] py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-3 mb-6">
            <BackButton fallback="/courses" label="Back" className="!bg-white/10 !border-white/20 !text-white hover:!bg-white/20" />
            <ShareButton label="Share Course" className="!bg-white/10 !border-white/20 !text-white hover:!bg-white/20" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-xs font-medium uppercase tracking-wider">
                {course.category?.name} • {course.difficulty}
              </span>
              <h1 className="text-4xl md:text-5xl font-editorial">{course.title}</h1>
              {course.subtitle && <p className="text-lg text-white/80">{course.subtitle}</p>}
              <div className="flex flex-wrap items-center gap-5 text-sm text-white/75 pt-2">
                <span>Instructor: <strong className="text-white">{course.instructor?.name}</strong></span>
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {course.durationHours} hours</span>
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> {course.averageRating || 'New'} ({course.reviewCount || 0} reviews)
                </span>
              </div>
            </div>

            <div className="card-luxury p-5 text-[#0F1E36]">
              {course.thumbnail?.url && (
                <img src={course.thumbnail.url} alt={course.title} className="w-full h-40 object-cover rounded-lg mb-4" />
              )}
              {error && <p className="text-xs text-red-700 mb-3">{error}</p>}
              {isEnrolled ? (
                <Link
                  to={`/student/courses/${course._id}/learn`}
                  className="w-full py-3 rounded-lg bg-[#1D4ED8] text-white font-medium text-sm flex items-center justify-center gap-2 hover:bg-[#1E40AF]"
                >
                  <PlayCircle className="w-4 h-4" /> Continue Learning
                </Link>
              ) : user?.role === 'instructor' || user?.role === 'admin' ? (
                <Link
                  to={`/instructor/courses/${course._id}/edit`}
                  className="w-full py-3 rounded-lg bg-[#0F1E36] text-white font-medium text-sm flex items-center justify-center gap-2"
                >
                  Manage Course
                </Link>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="w-full py-3 rounded-lg bg-[#1D4ED8] text-white font-medium text-sm hover:bg-[#1E40AF] cursor-pointer"
                >
                  {enrolling ? 'Enrolling...' : 'Enroll in Course (Free)'}
                </button>
              )}
              <p className="text-xs text-[#5B6472] text-center mt-3">
                {course.enrollmentCount || 0} students enrolled
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="card-luxury p-6">
            <h2 className="text-2xl font-editorial mb-3">Course Overview</h2>
            <p className="text-sm text-[#5B6472] leading-relaxed whitespace-pre-line">{course.description}</p>
          </section>

          {course.objectives?.length > 0 && (
            <section className="card-luxury p-6">
              <h2 className="text-2xl font-editorial mb-4">Learning Objectives</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {course.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#0F1E36]">
                    <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card-luxury p-6">
            <h2 className="text-2xl font-editorial mb-4">Curriculum</h2>
            {curriculum.length === 0 ? (
              <p className="text-sm text-[#5B6472]">Curriculum modules are being prepared.</p>
            ) : (
              <div className="space-y-4">
                {curriculum.map((mod, idx) => (
                  <div key={mod._id} className="border border-[#E5E0D8] rounded-lg overflow-hidden">
                    <div className="bg-[#FAF8F4] px-4 py-3 border-b border-[#E5E0D8] flex items-center justify-between">
                      <h3 className="font-semibold text-sm">
                        Module {idx + 1}: {mod.title}
                      </h3>
                      <span className="text-xs text-[#5B6472]">{mod.lessons?.length || 0} lessons</span>
                    </div>
                    <div className="divide-y divide-[#E5E0D8]">
                      {(mod.lessons || []).map((lesson) => (
                        <div key={lesson._id} className="px-4 py-3 flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2.5">
                            {canViewFullContent || lesson.isPreview ? (
                              <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                            ) : (
                              <Lock className="w-4 h-4 text-[#5B6472]" />
                            )}
                            <span>{lesson.title}</span>
                            {lesson.isPreview && (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8]">Preview</span>
                            )}
                          </div>
                          <span className="text-xs text-[#5B6472]">{lesson.durationMinutes} min</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {course.prerequisites?.length > 0 && (
            <div className="card-luxury p-6">
              <h3 className="font-semibold text-base mb-3">Prerequisites</h3>
              <ul className="space-y-2 text-sm text-[#5B6472] list-disc pl-4">
                {course.prerequisites.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="card-luxury p-6">
            <h3 className="font-semibold text-base mb-4">Student Reviews</h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#5B6472]">No reviews yet.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev._id} className="pb-3 border-b border-[#E5E0D8] last:border-none last:pb-0">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold">{rev.student?.name}</span>
                      <span className="flex items-center gap-0.5 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-500" /> {rev.rating}
                      </span>
                    </div>
                    <p className="text-sm text-[#5B6472]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <ScrollToTopButton />
    </div>
  );
}
