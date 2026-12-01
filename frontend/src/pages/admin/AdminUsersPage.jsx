import { useEffect, useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'instructor', department: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    const params = new URLSearchParams({ limit: 50 });
    if (roleFilter) params.set('role', roleFilter);
    if (search) params.set('search', search);
    api.get(`/users?${params.toString()}`).then((res) => setUsers(res.data?.data?.users || []));
  };

  useEffect(() => {
    load();
  }, [roleFilter, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', password: '', role: 'instructor', department: '' });
      setMsg('User account created.');
      load();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to create user');
    }
  };

  const toggleStatus = async (user) => {
    const nextStatus = user.status === 'active' ? 'inactive' : 'active';
    await api.patch(`/users/${user._id}`, { status: nextStatus });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user account permanently?')) return;
    await api.delete(`/users/${id}`);
    load();
  };

  return (
    <DashboardLayout title="Users & Roles">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="card-luxury p-5 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#1D4ED8]" /> Create Student or Instructor Account
          </h3>
          {msg && <p className="text-xs text-emerald-700">{msg}</p>}
          {err && <p className="text-xs text-red-700">{err}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (8+ chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
            >
              <option value="instructor">Instructor</option>
              <option value="student">Student</option>
              <option value="admin">Administrator</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-sm font-medium cursor-pointer">
              Create User
            </button>
          </div>
        </form>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg border border-[#E5E0D8] bg-white text-sm"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] bg-white text-sm"
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="instructor">Instructors</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        <div className="card-luxury overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F4] border-b border-[#E5E0D8] text-xs uppercase text-[#5B6472]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-5 py-3.5 font-medium">{u.name}</td>
                  <td className="px-5 py-3.5 text-[#5B6472]">{u.email}</td>
                  <td className="px-5 py-3.5 capitalize">{u.role}</td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => toggleStatus(u)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize cursor-pointer ${
                        u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {u.status}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button onClick={() => handleDelete(u._id)} className="text-red-700 hover:bg-red-50 p-1.5 rounded cursor-pointer">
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
