import { useEffect, useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetRole, setTargetRole] = useState('all');

  const load = () => {
    api.get('/announcements').then((res) => setAnnouncements(res.data?.data?.announcements || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/announcements', { title, content, scope: 'platform', targetRole });
    setTitle('');
    setContent('');
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/announcements/${id}`);
    load();
  };

  return (
    <DashboardLayout title="Platform Announcements">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="card-luxury p-5 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#1D4ED8]" /> Broadcast Announcement
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="md:col-span-2 px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
            >
              <option value="all">All Users</option>
              <option value="student">Students Only</option>
              <option value="instructor">Instructors Only</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            placeholder="Announcement message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
          />
          <button type="submit" className="px-5 py-2 rounded-lg bg-[#0F1E36] text-white text-sm font-medium cursor-pointer">
            Publish Announcement
          </button>
        </form>

        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a._id} className="card-luxury p-5 flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#1D4ED8]">
                  {a.scope} • Target: {a.targetRole}
                </span>
                <h4 className="font-semibold text-base mt-0.5">{a.title}</h4>
                <p className="text-sm text-[#5B6472] mt-1">{a.content}</p>
              </div>
              <button onClick={() => handleDelete(a._id)} className="text-red-700 p-1.5 hover:bg-red-50 rounded cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
