import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Trash2, Edit3, PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);

  const load = () => {
    api.get('/courses?limit=50').then((res) => setCourses(res.data?.data?.courses || []));
  };

  useEffect(() => {
    load();
  }, []);

  const togglePublish = async (id) => {
    await api.patch(`/courses/${id}/publish`);
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course permanently?')) return;
    await api.delete(`/courses/${id}`);
    load();
  };

  return (
    <DashboardLayout title="Manage All Courses">
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link
            to="/instructor/courses/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium"
          >
            <PlusCircle className="w-4 h-4" /> Create Course
          </Link>
        </div>

        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F4] border-b border-[#E5E0D8] text-xs uppercase text-[#5B6472]">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Instructor</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Enrolled</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {courses.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3.5 font-medium">{c.title}</td>
                  <td className="px-5 py-3.5 text-[#5B6472]">{c.instructor?.name}</td>
                  <td className="px-5 py-3.5 capitalize">{c.status}</td>
                  <td className="px-5 py-3.5">{c.enrollmentCount || 0}</td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    <Link
                      to={`/instructor/courses/${c._id}/edit`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E0D8] text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      onClick={() => togglePublish(c._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E0D8] text-xs cursor-pointer"
                    >
                      {c.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {c.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button onClick={() => handleDelete(c._id)} className="text-red-700 p-1 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
