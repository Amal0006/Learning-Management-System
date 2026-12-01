import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/enrollments/my')
      .then((res) => setEnrollments(res.data?.data?.enrollments || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Learning">
      {loading ? (
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading your courses...</div>
      ) : enrollments.length === 0 ? (
        <div className="card-luxury p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#5B6472] mx-auto" />
          <h3 className="text-lg font-semibold">No enrolled courses yet</h3>
          <p className="text-sm text-[#5B6472]">Browse our catalog to enroll in your first course.</p>
          <Link
            to="/courses"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enr) => {
            const pct = enr.progress?.completionPercentage || 0;
            return (
              <div key={enr._id} className="card-luxury overflow-hidden flex flex-col">
                <div className="h-40 bg-[#F2EFE9] flex items-center justify-center">
                  {enr.course?.thumbnail?.url ? (
                    <img src={enr.course.thumbnail.url} alt={enr.course.title} className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-10 h-10 text-[#5B6472]/50" />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    {enr.course?.category?.name}
                  </span>
                  <h3 className="font-semibold text-lg mt-1 mb-3">{enr.course?.title}</h3>
                  <div className="mt-auto space-y-3">
                    <div>
                      <div className="flex justify-between text-xs text-[#5B6472] mb-1">
                        <span>Progress</span>
                        <span className="font-semibold text-[#0F1E36]">{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#F2EFE9] overflow-hidden">
                        <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <Link
                      to={`/student/courses/${enr.course._id}/learn`}
                      className="w-full py-2.5 rounded-lg bg-[#0F1E36] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#1E3356]"
                    >
                      <PlayCircle className="w-4 h-4" /> {pct === 100 ? 'Review Course' : 'Continue Learning'}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
