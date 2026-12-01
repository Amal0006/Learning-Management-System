import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/admin')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Administrator Dashboard">
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading platform analytics...</div>
      </DashboardLayout>
    );
  }

  const s = data?.stats || {};

  return (
    <DashboardLayout title="Administrator Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { label: 'Students', value: s.totalStudents },
            { label: 'Instructors', value: s.totalInstructors },
            { label: 'Total Courses', value: s.totalCourses },
            { label: 'Published', value: s.publishedCourses },
            { label: 'Drafts', value: s.draftCourses },
            { label: 'Enrollments', value: s.totalEnrollments },
          ].map((card) => (
            <div key={card.label} className="card-luxury p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6472]">{card.label}</p>
              <p className="text-3xl font-editorial mt-1">{card.value || 0}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Top Courses by Enrollment</h3>
            {(data?.topCourses || []).length === 0 ? (
              <p className="text-sm text-[#5B6472] py-12 text-center">No published courses yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topCourses.map((c) => ({ name: c.title.slice(0, 15), enrollments: c.enrollmentCount }))}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="enrollments" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card-luxury p-6">
            <h3 className="text-xl font-editorial mb-4">Recent Registrations</h3>
            <div className="divide-y divide-[#E5E0D8]">
              {(data?.recentUsers || []).map((u) => (
                <div key={u._id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-[#5B6472]">{u.email}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs capitalize bg-[#F2EFE9]">{u.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
