import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Award, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import api from '../../services/api.js';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/analytics/student'), api.get('/notifications')])
      .then(([dashRes, notifRes]) => {
        setData(dashRes.data.data);
        setUnread(notifRes.data?.data?.unreadCount || 0);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Student Dashboard" unreadCount={unread}>
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading your academic overview...</div>
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const chartData = (data?.progressList || []).map((p) => ({
    name: p.course?.title?.slice(0, 18) || 'Course',
    progress: p.completionPercentage || 0,
  }));

  return (
    <DashboardLayout title="Student Dashboard" unreadCount={unread}>
      <div className="space-y-6">
        <div className="card-luxury p-6 bg-[#0F1E36] text-[#FAF8F4]">
          <p className="text-xs uppercase tracking-widest text-white/60">Academic Overview</p>
          <h2 className="text-3xl font-editorial mt-1">Welcome back, {user?.name}</h2>
          <p className="text-sm text-white/75 mt-1">
            Track your active courses, upcoming assignment deadlines, and earned credentials.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Enrolled Courses</p>
            <p className="text-3xl font-editorial mt-2">{stats.enrolledCount || 0}</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Completed</p>
            <p className="text-3xl font-editorial mt-2">{stats.completedCourses || 0}</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Avg. Progress</p>
            <p className="text-3xl font-editorial mt-2 text-[#1D4ED8]">{stats.averageCompletion || 0}%</p>
          </div>
          <div className="card-luxury p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472]">Certificates</p>
            <p className="text-3xl font-editorial mt-2">{stats.certificatesCount || 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Course Completion Progress</h3>
            {chartData.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#5B6472]">
                Enroll in a course to see your progress analytics.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="progress" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Upcoming Deadlines</h3>
            {data?.upcomingAssignments?.length === 0 ? (
              <p className="text-sm text-[#5B6472]">No upcoming assignments.</p>
            ) : (
              <div className="space-y-3">
                {data.upcomingAssignments.map((a) => (
                  <Link
                    key={a._id}
                    to={`/student/courses/${a.course?._id}/learn`}
                    className="block p-3 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8] hover:border-[#1D4ED8]"
                  >
                    <p className="text-xs text-[#1D4ED8] font-medium">{a.course?.title}</p>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-xs text-[#5B6472] mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Due {new Date(a.dueDate).toLocaleDateString()}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-luxury p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-editorial">Recent Quiz Results</h3>
            </div>
            {data?.quizAttempts?.length === 0 ? (
              <p className="text-sm text-[#5B6472]">No quiz attempts recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.quizAttempts.map((att) => (
                  <div key={att._id} className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8]">
                    <div>
                      <p className="text-sm font-semibold">{att.quiz?.title}</p>
                      <p className="text-xs text-[#5B6472]">{att.course?.title}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${att.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {att.percentage}% ({att.passed ? 'Passed' : 'Review'})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Recent Learning Activity</h3>
            {data?.recentActivity?.length === 0 ? (
              <p className="text-sm text-[#5B6472]">Start a lesson to record activity.</p>
            ) : (
              <div className="space-y-2.5">
                {data.recentActivity.map((act, i) => (
                  <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-[#E5E0D8] last:border-none">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                      <div>
                        <p className="font-medium">{act.entityTitle || act.action}</p>
                        <p className="text-xs text-[#5B6472]">{act.courseTitle}</p>
                      </div>
                    </div>
                    <span className="text-xs text-[#5B6472]">{new Date(act.timestamp).toLocaleDateString()}</span>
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
