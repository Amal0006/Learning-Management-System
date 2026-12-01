import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    api.get('/categories?all=true').then((res) => setCategories(res.data?.data?.categories || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/categories', { name, description });
      setName('');
      setDescription('');
      load();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to create category');
    }
  };

  const handleDelete = async (id) => {
    setErr('');
    try {
      await api.delete(`/categories/${id}`);
      load();
    } catch (error) {
      setErr(error.response?.data?.message || 'Cannot delete category');
    }
  };

  return (
    <DashboardLayout title="Course Categories">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="card-luxury p-5 space-y-3">
          <h3 className="font-semibold text-sm">Add Category</h3>
          {err && <p className="text-xs text-red-700">{err}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Category name (e.g. Computer Science)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <input
              type="text"
              placeholder="Short description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> Add Category
            </button>
          </div>
        </form>

        <div className="card-luxury divide-y divide-[#E5E0D8]">
          {categories.map((c) => (
            <div key={c._id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{c.name}</p>
                <p className="text-xs text-[#5B6472]">{c.description || c.slug}</p>
              </div>
              <button onClick={() => handleDelete(c._id)} className="text-red-700 hover:bg-red-50 p-1.5 rounded cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
