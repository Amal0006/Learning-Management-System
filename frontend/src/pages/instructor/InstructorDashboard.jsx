import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { BookOpen, Users, ClipboardCheck, PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function InstructorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/instructor')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Instructor Dashboard">
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading instructor analytics...</div>
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const chartData = (data?.courses || []).map((c) => ({
    name: c.title.slice(0, 16),
    students: c.enrollmentCount || 0,
  }));

  return (
    <DashboardLayout title="Instructor Dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-editorial">Teaching Overview</h2>
            <p className="text-sm text-[#5B6472]">Monitor your courses, student enrollments, and pending grading.</p>
          </div>
          <Link
            to="/instructor/courses/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF]"
          >
            <PlusCircle className="w-4 h-4" /> Create Course
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Total Courses</p>
            <p className="text-3xl font-editorial mt-2">{stats.totalCourses || 0}</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Published</p>
            <p className="text-3xl font-editorial mt-2">{stats.publishedCourses || 0}</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Enrolled Students</p>
            <p className="text-3xl font-editorial mt-2 text-[#1D4ED8]">{stats.totalEnrolledStudents || 0}</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Pending Grading</p>
            <p className="text-3xl font-editorial mt-2 text-amber-700">{stats.pendingSubmissions || 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Enrollment by Course</h3>
            {chartData.length === 0 ? (
              <p className="text-sm text-[#5B6472] py-12 text-center">No courses created yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="students" fill="#0F1E36" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card-luxury p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-editorial">Recent Submissions</h3>
              <Link to="/instructor/grading" className="text-xs font-medium text-[#1D4ED8] hover:underline">
                Open Grading Queue
              </Link>
            </div>
            {data?.recentSubmissions?.length === 0 ? (
              <p className="text-sm text-[#5B6472]">No student submissions yet.</p>
            ) : (
              <div className="space-y-3">
                {data.recentSubmissions.map((sub) => (
                  <div key={sub._id} className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8] flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{sub.student?.name}</p>
                      <p className="text-xs text-[#5B6472]">{sub.assignment?.title} • {sub.course?.title}</p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full capitalize bg-white border border-[#E5E0D8]">
                      {sub.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
