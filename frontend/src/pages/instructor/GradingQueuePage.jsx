import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function GradingQueuePage() {
  const [submissions, setSubmissions] = useState([]);
  const [marks, setMarks] = useState({});
  const [feedback, setFeedback] = useState({});
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/submissions/instructor/pending')
      .then((res) => setSubmissions(res.data?.data?.submissions || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleGrade = async (subId) => {
    setMsg('');
    await api.patch(`/submissions/${subId}/grade`, {
      marksObtained: Number(marks[subId] ?? 0),
      feedback: feedback[subId] || '',
    });
    setMsg('Submission graded and student notified.');
    load();
  };

  return (
    <DashboardLayout title="Grading Queue">
      <div className="space-y-4">
        {msg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {msg}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-[#5B6472]">Loading submissions...</div>
        ) : submissions.length === 0 ? (
          <div className="card-luxury p-12 text-center text-sm text-[#5B6472]">
            All caught up! No pending submissions to grade.
          </div>
        ) : (
          submissions.map((s) => (
            <div key={s._id} className="card-luxury p-6 space-y-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase text-[#1D4ED8]">{s.course?.title}</span>
                  <h3 className="font-semibold text-lg">{s.assignment?.title}</h3>
                  <p className="text-xs text-[#5B6472]">
                    Student: <strong>{s.student?.name}</strong> ({s.student?.email}) • Submitted{' '}
                    {new Date(s.submittedAt).toLocaleString()}
                  </p>
                </div>
                <span className={`px-2.5 py-1 h-fit rounded-full text-xs font-semibold capitalize ${s.isLate ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                  {s.status}
                </span>
              </div>

              {s.textContent && (
                <div className="p-4 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8] text-sm whitespace-pre-line">
                  {s.textContent}
                </div>
              )}

              {s.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {s.attachments.map((att, i) => (
                    <a
                      key={i}
                      href={att.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#F2EFE9] text-[#1D4ED8] hover:underline"
                    >
                      Attachment: {att.fileName}
                    </a>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-[#E5E0D8]">
                <input
                  type="number"
                  min={0}
                  max={s.assignment?.maxMarks || 100}
                  placeholder={`Marks / ${s.assignment?.maxMarks || 100}`}
                  value={marks[s._id] ?? ''}
                  onChange={(e) => setMarks((prev) => ({ ...prev, [s._id]: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
                <input
                  type="text"
                  placeholder="Instructor feedback..."
                  value={feedback[s._id] || ''}
                  onChange={(e) => setFeedback((prev) => ({ ...prev, [s._id]: e.target.value }))}
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                />
                <button
                  onClick={() => handleGrade(s._id)}
                  className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-sm font-medium cursor-pointer"
                >
                  Save Grade
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
