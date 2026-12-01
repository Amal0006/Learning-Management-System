import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, Clock, Star, GraduationCap } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';

function CatalogContent() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data?.data?.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 9 });
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (difficulty) params.set('difficulty', difficulty);

    api
      .get(`/courses?${params.toString()}`)
      .then((res) => {
        setCourses(res.data?.data?.courses || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [search, category, difficulty, page]);

  return (
    <div className="space-y-6">
      <div className="card-luxury p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5B6472] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search courses by title, topic, or keyword..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-[#FAF8F4]/50"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => {
            setPage(1);
            setDifficulty(e.target.value);
          }}
          className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card-luxury h-72 animate-pulse bg-[#F2EFE9]/60" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="card-luxury p-12 text-center">
          <BookOpen className="w-10 h-10 text-[#5B6472] mx-auto mb-3" />
          <h3 className="font-semibold text-lg">No courses found</h3>
          <p className="text-sm text-[#5B6472] mt-1">Try adjusting your search or category filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Link key={course._id} to={`/courses/${course._id}`} className="card-luxury overflow-hidden flex flex-col">
              <div className="h-44 bg-[#F2EFE9] flex items-center justify-center overflow-hidden">
                {course.thumbnail?.url ? (
                  <img src={course.thumbnail.url} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen className="w-10 h-10 text-[#5B6472]/50" />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    {course.category?.name || 'General'}
                  </span>
                  <span className="capitalize px-2 py-0.5 rounded bg-[#F2EFE9] text-[#0F1E36]">
                    {course.difficulty}
                  </span>
                </div>
                <h3 className="font-semibold text-lg text-[#0F1E36] mb-1 line-clamp-2">{course.title}</h3>
                <p className="text-xs text-[#5B6472] mb-2">By {course.instructor?.name || 'Faculty'}</p>
                <p className="text-sm text-[#5B6472] line-clamp-2 mb-4 flex-1">{course.description}</p>
                <div className="flex items-center justify-between text-xs text-[#5B6472] pt-3 border-t border-[#E5E0D8]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {course.durationHours}h
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {course.averageRating || 'New'} ({course.reviewCount || 0})
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                p === page ? 'bg-[#0F1E36] text-white' : 'bg-white border border-[#E5E0D8] text-[#0F1E36]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CourseCatalogPage() {
  const { user } = useAuth();
  if (user) {
    return (
      <DashboardLayout title="Course Catalog">
        <CatalogContent />
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      <header className="border-b border-[#E5E0D8] bg-white px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0F1E36] text-white flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-editorial text-2xl">Athenaeum</span>
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link to="/login" className="text-[#0F1E36] hover:text-[#1D4ED8]">Sign In</Link>
          <Link to="/register" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white">Get Started</Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-10">
        <h1 className="text-4xl font-editorial mb-6">Course Catalog</h1>
        <CatalogContent />
      </main>
    </div>
  );
}
