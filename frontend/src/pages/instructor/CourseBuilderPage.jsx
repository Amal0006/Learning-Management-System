import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Upload, CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function CourseBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: '',
    difficulty: 'beginner',
    durationHours: 8,
    objectivesText: '',
    prerequisitesText: '',
    status: 'draft',
  });
  const [curriculum, setCurriculum] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [tab, setTab] = useState('details');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Sub-forms
  const [modTitle, setModTitle] = useState('');
  const [lessonForms, setLessonForms] = useState({});
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState('pdf');
  const [matUrl, setMatUrl] = useState('');
  const [matFile, setMatFile] = useState(null);

  const [quizTitle, setQuizTitle] = useState('');
  const [quizDur, setQuizDur] = useState(20);
  const [quizPass, setQuizPass] = useState(50);
  const [qPrompt, setQPrompt] = useState({});
  const [qOpt1, setQOpt1] = useState({});
  const [qOpt2, setQOpt2] = useState({});
  const [qCorrect, setQCorrect] = useState({});

  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignDue, setAssignDue] = useState('');
  const [assignMarks, setAssignMarks] = useState(100);

  const loadCourseData = async () => {
    if (isNew) return;
    const [cRes, qRes, aRes, mRes] = await Promise.all([
      api.get(`/courses/${id}`),
      api.get(`/courses/${id}/quizzes`),
      api.get(`/courses/${id}/assignments`),
      api.get(`/courses/${id}/materials`),
    ]);
    const c = cRes.data.data.course;
    setForm({
      title: c.title,
      subtitle: c.subtitle || '',
      description: c.description,
      category: c.category?._id || '',
      difficulty: c.difficulty,
      durationHours: c.durationHours,
      objectivesText: (c.objectives || []).join('\n'),
      prerequisitesText: (c.prerequisites || []).join('\n'),
      status: c.status,
    });
    setCurriculum(cRes.data.data.curriculum || []);
    setQuizzes(qRes.data.data.quizzes || []);
    setAssignments(aRes.data.data.assignments || []);
    setMaterials(mRes.data.data.materials || []);
  };

  useEffect(() => {
    api.get('/categories').then((res) => {
      const cats = res.data?.data?.categories || [];
      setCategories(cats);
      if (isNew && cats[0]) {
        setForm((prev) => ({ ...prev, category: cats[0]._id }));
      }
    });
    loadCourseData();
  }, [id]);

  const saveCourseDetails = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const payload = {
      title: form.title,
      subtitle: form.subtitle,
      description: form.description,
      category: form.category,
      difficulty: form.difficulty,
      durationHours: Number(form.durationHours),
      objectives: form.objectivesText.split('\n').map((s) => s.trim()).filter(Boolean),
      prerequisites: form.prerequisitesText.split('\n').map((s) => s.trim()).filter(Boolean),
      status: form.status,
    };

    try {
      if (isNew) {
        const res = await api.post('/courses', payload);
        navigate(`/instructor/courses/${res.data.data.course._id}/edit`, { replace: true });
      } else {
        await api.patch(`/courses/${id}`, payload);
        setMsg('Course details saved.');
      }
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to save course');
    }
  };

  const uploadThumbnail = async (file) => {
    if (!file || isNew) return;
    const fd = new FormData();
    fd.append('thumbnail', file);
    try {
      await api.post(`/courses/${id}/thumbnail`, fd);
      setMsg('Thumbnail uploaded to Cloudinary.');
    } catch (error) {
      setErr(error.response?.data?.message || 'Thumbnail upload failed');
    }
  };

  const addModule = async (e) => {
    e.preventDefault();
    await api.post(`/courses/${id}/modules`, { title: modTitle });
    setModTitle('');
    loadCourseData();
  };

  const addLesson = async (moduleId) => {
    const lf = lessonForms[moduleId] || {};
    if (!lf.title) return;
    await api.post(`/modules/${moduleId}/lessons`, {
      title: lf.title,
      content: lf.content || '',
      videoUrl: lf.videoUrl || '',
      durationMinutes: Number(lf.durationMinutes || 10),
    });
    setLessonForms((prev) => ({ ...prev, [moduleId]: {} }));
    loadCourseData();
  };

  const addMaterial = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', matTitle);
    fd.append('type', matType);
    if (matFile) fd.append('file', matFile);
    else fd.append('externalUrl', matUrl);

    try {
      await api.post(`/courses/${id}/materials`, fd);
      setMatTitle('');
      setMatUrl('');
      setMatFile(null);
      loadCourseData();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to add material');
    }
  };

  const createQuiz = async (e) => {
    e.preventDefault();
    await api.post(`/courses/${id}/quizzes`, {
      title: quizTitle,
      durationMinutes: Number(quizDur),
      passingMarks: Number(quizPass),
      isPublished: true,
    });
    setQuizTitle('');
    loadCourseData();
  };

  const addQuestion = async (quizId) => {
    const prompt = qPrompt[quizId];
    const o1 = qOpt1[quizId];
    const o2 = qOpt2[quizId];
    const correctIdx = Number(qCorrect[quizId] ?? 0);
    if (!prompt || !o1 || !o2) return;

    await api.post(`/quizzes/${quizId}/questions`, {
      type: 'multiple_choice',
      prompt,
      points: 10,
      options: [
        { text: o1, isCorrect: correctIdx === 0 },
        { text: o2, isCorrect: correctIdx === 1 },
      ],
    });
    setQPrompt((prev) => ({ ...prev, [quizId]: '' }));
    setQOpt1((prev) => ({ ...prev, [quizId]: '' }));
    setQOpt2((prev) => ({ ...prev, [quizId]: '' }));
    loadCourseData();
  };

  const createAssignment = async (e) => {
    e.preventDefault();
    await api.post(`/courses/${id}/assignments`, {
      title: assignTitle,
      description: assignDesc,
      dueDate: assignDue,
      maxMarks: Number(assignMarks),
    });
    setAssignTitle('');
    setAssignDesc('');
    setAssignDue('');
    loadCourseData();
  };

  return (
    <DashboardLayout title={isNew ? 'Create New Course' : 'Course Builder'}>
      <div className="space-y-6">
        {msg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {msg}
          </div>
        )}
        {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">{err}</div>}

        {!isNew && (
          <div className="flex flex-wrap gap-2 border-b border-[#E5E0D8] pb-3">
            {[
              { id: 'details', label: 'Course Details' },
              { id: 'curriculum', label: 'Modules & Lessons' },
              { id: 'materials', label: 'Learning Materials' },
              { id: 'quizzes', label: 'Quizzes' },
              { id: 'assignments', label: 'Assignments' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                  tab === t.id ? 'bg-[#0F1E36] text-white' : 'bg-white border border-[#E5E0D8] text-[#5B6472]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {tab === 'details' && (
          <form onSubmit={saveCourseDetails} className="card-luxury p-6 space-y-5 max-w-3xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Category</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Subtitle</label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  min={0}
                  value={form.durationHours}
                  onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Objectives (one per line)</label>
                <textarea
                  rows={3}
                  value={form.objectivesText}
                  onChange={(e) => setForm({ ...form, objectivesText: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Prerequisites (one per line)</label>
                <textarea
                  rows={3}
                  value={form.prerequisitesText}
                  onChange={(e) => setForm({ ...form, prerequisitesText: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
            </div>

            {!isNew && (
              <div>
                <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Course Thumbnail (Cloudinary)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadThumbnail(e.target.files?.[0])}
                  className="text-sm"
                />
              </div>
            )}

            <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#0F1E36] text-white text-sm font-medium cursor-pointer">
              {isNew ? 'Create Course & Continue' : 'Save Course Details'}
            </button>
          </form>
        )}

        {tab === 'curriculum' && (
          <div className="space-y-6">
            <form onSubmit={addModule} className="card-luxury p-5 flex gap-3">
              <input
                type="text"
                required
                placeholder="New module title..."
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium flex items-center gap-1 cursor-pointer">
                <Plus className="w-4 h-4" /> Add Module
              </button>
            </form>

            {curriculum.map((mod, idx) => (
              <div key={mod._id} className="card-luxury p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base">Module {idx + 1}: {mod.title}</h3>
                  <button
                    onClick={() => api.delete(`/modules/${mod._id}`).then(loadCourseData)}
                    className="text-red-700 text-xs hover:underline cursor-pointer"
                  >
                    Delete Module
                  </button>
                </div>

                <div className="space-y-2 pl-4 border-l-2 border-[#E5E0D8]">
                  {(mod.lessons || []).map((les) => (
                    <div key={les._id} className="flex items-center justify-between text-sm py-1.5">
                      <span>{les.title} ({les.durationMinutes} min)</span>
                      <button
                        onClick={() => api.delete(`/lessons/${les._id}`).then(loadCourseData)}
                        className="text-red-600 text-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-[#E5E0D8]">
                  <input
                    type="text"
                    placeholder="Lesson title"
                    value={lessonForms[mod._id]?.title || ''}
                    onChange={(e) =>
                      setLessonForms((p) => ({ ...p, [mod._id]: { ...p[mod._id], title: e.target.value } }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Lesson content / notes"
                    value={lessonForms[mod._id]?.content || ''}
                    onChange={(e) =>
                      setLessonForms((p) => ({ ...p, [mod._id]: { ...p[mod._id], content: e.target.value } }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Video URL (optional)"
                    value={lessonForms[mod._id]?.videoUrl || ''}
                    onChange={(e) =>
                      setLessonForms((p) => ({ ...p, [mod._id]: { ...p[mod._id], videoUrl: e.target.value } }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => addLesson(mod._id)}
                    className="px-3 py-1.5 rounded-lg bg-[#0F1E36] text-white text-xs font-medium cursor-pointer"
                  >
                    Add Lesson
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'materials' && (
          <div className="space-y-6">
            <form onSubmit={addMaterial} className="card-luxury p-5 space-y-3">
              <h3 className="font-semibold text-sm">Upload Learning Material</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Material title"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
                <select
                  value={matType}
                  onChange={(e) => setMatType(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-white"
                >
                  <option value="pdf">PDF Document</option>
                  <option value="presentation">Presentation</option>
                  <option value="notes">Study Notes</option>
                  <option value="video">Video Link</option>
                  <option value="resource">Resource</option>
                </select>
                <input
                  type="text"
                  placeholder="External URL (if not uploading file)"
                  value={matUrl}
                  onChange={(e) => setMatUrl(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
              <div className="flex items-center justify-between">
                <input type="file" onChange={(e) => setMatFile(e.target.files?.[0])} className="text-xs" />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Add Material
                </button>
              </div>
            </form>

            <div className="card-luxury divide-y divide-[#E5E0D8]">
              {materials.map((m) => (
                <div key={m._id} className="p-4 flex items-center justify-between text-sm">
                  <div>
                    <span className="text-xs uppercase font-semibold text-[#1D4ED8] mr-2">{m.type}</span>
                    <a href={m.fileUrl || m.externalUrl} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                      {m.title}
                    </a>
                  </div>
                  <button
                    onClick={() => api.delete(`/materials/${m._id}`).then(loadCourseData)}
                    className="text-red-700 text-xs cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'quizzes' && (
          <div className="space-y-6">
            <form onSubmit={createQuiz} className="card-luxury p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Quiz title"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <input
                type="number"
                min={1}
                placeholder="Duration (min)"
                value={quizDur}
                onChange={(e) => setQuizDur(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="Passing %"
                value={quizPass}
                onChange={(e) => setQuizPass(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer">
                Create Quiz
              </button>
            </form>

            {quizzes.map((q) => (
              <div key={q._id} className="card-luxury p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">{q.title} ({q.totalMarks} pts)</h4>
                  <button
                    onClick={() => api.delete(`/quizzes/${q._id}`).then(loadCourseData)}
                    className="text-red-700 text-xs cursor-pointer"
                  >
                    Delete Quiz
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2 border-t border-[#E5E0D8]">
                  <input
                    type="text"
                    placeholder="Question prompt"
                    value={qPrompt[q._id] || ''}
                    onChange={(e) => setQPrompt((p) => ({ ...p, [q._id]: e.target.value }))}
                    className="md:col-span-2 px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Option A"
                    value={qOpt1[q._id] || ''}
                    onChange={(e) => setQOpt1((p) => ({ ...p, [q._id]: e.target.value }))}
                    className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Option B"
                    value={qOpt2[q._id] || ''}
                    onChange={(e) => setQOpt2((p) => ({ ...p, [q._id]: e.target.value }))}
                    className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                  />
                  <div className="flex gap-2">
                    <select
                      value={qCorrect[q._id] ?? 0}
                      onChange={(e) => setQCorrect((p) => ({ ...p, [q._id]: e.target.value }))}
                      className="px-2 py-1.5 rounded-lg border border-[#E5E0D8] text-xs bg-white"
                    >
                      <option value={0}>A is Correct</option>
                      <option value={1}>B is Correct</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => addQuestion(q._id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0F1E36] text-white text-xs cursor-pointer"
                    >
                      + Q
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'assignments' && (
          <div className="space-y-6">
            <form onSubmit={createAssignment} className="card-luxury p-5 space-y-3">
              <h3 className="font-semibold text-sm">Create Assignment</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Assignment title"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
                <input
                  type="datetime-local"
                  required
                  value={assignDue}
                  onChange={(e) => setAssignDue(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={assignMarks}
                  onChange={(e) => setAssignMarks(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Assignment description & instructions..."
                value={assignDesc}
                onChange={(e) => setAssignDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer">
                Create Assignment
              </button>
            </form>

            <div className="card-luxury divide-y divide-[#E5E0D8]">
              {assignments.map((a) => (
                <div key={a._id} className="p-4 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-xs text-[#5B6472]">
                      Due: {new Date(a.dueDate).toLocaleString()} • {a.maxMarks} marks
                    </p>
                  </div>
                  <button
                    onClick={() => api.delete(`/assignments/${a._id}`).then(loadCourseData)}
                    className="text-red-700 text-xs cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
