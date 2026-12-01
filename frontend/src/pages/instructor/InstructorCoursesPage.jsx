import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Edit3, Eye, EyeOff, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/courses?mine=true&limit=50')
      .then((res) => setCourses(res.data?.data?.courses || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const togglePublish = async (id) => {
    await api.patch(`/courses/${id}/publish`);
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course and all its modules/lessons?')) return;
    await api.delete(`/courses/${id}`);
    load();
  };

  return (
    <DashboardLayout title="My Courses">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-sm text-[#5B6472]">Manage your authored courses, curriculum, and assessments.</p>
          <Link
            to="/instructor/courses/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium"
          >
            <PlusCircle className="w-4 h-4" /> New Course
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#5B6472]">Loading courses...</div>
        ) : courses.length === 0 ? (
          <div className="card-luxury p-12 text-center">
            <p className="text-sm text-[#5B6472]">You haven’t created any courses yet.</p>
          </div>
        ) : (
          <div className="card-luxury overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F4] border-b border-[#E5E0D8] text-xs uppercase text-[#5B6472]">
                <tr>
                  <th className="px-5 py-3.5">Course</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Enrolled</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {courses.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FAF8F4]/50">
                    <td className="px-5 py-4 font-medium">{c.title}</td>
                    <td className="px-5 py-4 text-[#5B6472]">{c.category?.name}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                          c.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">{c.enrollmentCount || 0}</td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <Link
                        to={`/instructor/courses/${c._id}/edit`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-xs font-medium hover:bg-[#F2EFE9]"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Builder
                      </Link>
                      <button
                        onClick={() => togglePublish(c._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-xs font-medium hover:bg-[#F2EFE9] cursor-pointer"
                      >
                        {c.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {c.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        onClick={() => handleDelete(c._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-red-700 hover:bg-red-50 text-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
