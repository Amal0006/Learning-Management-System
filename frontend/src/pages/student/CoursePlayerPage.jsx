import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  FileText,
  HelpCircle,
  MessageSquare,
  Star,
  Download,
  Clock,
  ArrowLeft,
  Send,
  Award,
  ThumbsUp,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function CoursePlayerPage() {
  const { id: courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [curriculum, setCurriculum] = useState([]);
  const [progress, setProgress] = useState({ completedLessons: [], completionPercentage: 0 });
  const [activeLesson, setActiveLesson] = useState(null);
  const [lessonMaterials, setLessonMaterials] = useState([]);
  const [tab, setTab] = useState('lessons');

  const [quizzes, setQuizzes] = useState([]);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [attemptQuestions, setAttemptQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  const [assignments, setAssignments] = useState([]);
  const [subText, setSubText] = useState({});
  const [subFile, setSubFile] = useState({});
  const [subMsg, setSubMsg] = useState('');

  const [discussions, setDiscussions] = useState([]);
  const [discTitle, setDiscTitle] = useState('');
  const [discContent, setDiscContent] = useState('');
  const [replyText, setReplyText] = useState({});

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const [certBanner, setCertBanner] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [courseRes, progRes, quizRes, assignRes, discRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/progress/courses/${courseId}`),
        api.get(`/courses/${courseId}/quizzes`),
        api.get(`/courses/${courseId}/assignments`),
        api.get(`/courses/${courseId}/discussions`),
      ]);
      const cData = courseRes.data.data;
      setCourse(cData.course);
      setCurriculum(cData.curriculum || []);
      setProgress(progRes.data.data.progress);
      setQuizzes(quizRes.data.data.quizzes || []);
      setAssignments(assignRes.data.data.assignments || []);
      setDiscussions(discRes.data.data.discussions || []);

      if (!activeLesson && cData.curriculum?.[0]?.lessons?.[0]) {
        selectLesson(cData.curriculum[0].lessons[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [courseId]);

  const selectLesson = async (lessonId) => {
    const res = await api.get(`/lessons/${lessonId}`);
    setActiveLesson(res.data.data.lesson);
    setLessonMaterials(res.data.data.materials || []);
  };

  const toggleComplete = async (lessonId) => {
    const res = await api.post(`/progress/lessons/${lessonId}/toggle`);
    setProgress(res.data.data.progress);
    if (res.data.data.certificateIssued) {
      setCertBanner(`Certificate issued! ID: ${res.data.data.certificate.certificateId}`);
    }
  };

  const startQuiz = async (quizId) => {
    setQuizResult(null);
    const res = await api.post(`/quizzes/${quizId}/start`);
    setActiveAttempt(res.data.data.attempt);
    setAttemptQuestions(res.data.data.questions);
    setAnswers({});
  };

  const submitQuiz = async () => {
    const payload = Object.entries(answers).map(([questionId, selectedOptionIndex]) => ({
      questionId,
      selectedOptionIndex,
    }));
    const res = await api.post(`/quiz-attempts/${activeAttempt._id}/submit`, { answers: payload });
    setQuizResult(res.data.data.attempt);
    setActiveAttempt(null);
    const quizRes = await api.get(`/courses/${courseId}/quizzes`);
    setQuizzes(quizRes.data.data.quizzes || []);
  };

  const submitAssignment = async (assignmentId) => {
    setSubMsg('');
    const formData = new FormData();
    formData.append('textContent', subText[assignmentId] || '');
    if (subFile[assignmentId]) {
      formData.append('file', subFile[assignmentId]);
    }
    const res = await api.post(`/assignments/${assignmentId}/submit`, formData);
    setSubMsg(res.data.message);
    const assignRes = await api.get(`/courses/${courseId}/assignments`);
    setAssignments(assignRes.data.data.assignments || []);
  };

  const createDiscussion = async (e) => {
    e.preventDefault();
    await api.post(`/courses/${courseId}/discussions`, { title: discTitle, content: discContent });
    setDiscTitle('');
    setDiscContent('');
    const discRes = await api.get(`/courses/${courseId}/discussions`);
    setDiscussions(discRes.data.data.discussions || []);
  };

  const postReply = async (discussionId) => {
    if (!replyText[discussionId]?.trim()) return;
    await api.post(`/discussions/${discussionId}/replies`, { content: replyText[discussionId] });
    setReplyText((prev) => ({ ...prev, [discussionId]: '' }));
    const discRes = await api.get(`/courses/${courseId}/discussions`);
    setDiscussions(discRes.data.data.discussions || []);
  };

  const toggleLike = async (discussionId) => {
    await api.post(`/discussions/${discussionId}/like`);
    const discRes = await api.get(`/courses/${courseId}/discussions`);
    setDiscussions(discRes.data.data.discussions || []);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    await api.post(`/courses/${courseId}/reviews`, { rating, comment: reviewComment });
    setReviewMsg('Review saved!');
  };

  if (loading) {
    return (
      <DashboardLayout title="Course Workspace">
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading course workspace...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={course?.title || 'Course Workspace'}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/student/my-courses" className="inline-flex items-center gap-1.5 text-sm text-[#5B6472] hover:text-[#0F1E36]">
            <ArrowLeft className="w-4 h-4" /> My Learning
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#5B6472]">Course Progress:</span>
            <div className="w-36 h-2.5 rounded-full bg-[#E5E0D8] overflow-hidden">
              <div className="h-full bg-[#1D4ED8]" style={{ width: `${progress.completionPercentage || 0}%` }} />
            </div>
            <span className="text-sm font-semibold text-[#0F1E36]">{progress.completionPercentage || 0}%</span>
          </div>
        </div>

        {certBanner && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium">
              <Award className="w-5 h-5" /> {certBanner}
            </span>
            <Link to="/student/certificates" className="text-xs font-semibold underline">
              View Certificate
            </Link>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-[#E5E0D8] pb-3">
          {[
            { id: 'lessons', label: 'Lessons & Materials' },
            { id: 'quizzes', label: `Quizzes (${quizzes.length})` },
            { id: 'assignments', label: `Assignments (${assignments.length})` },
            { id: 'discussions', label: `Discussions (${discussions.length})` },
            { id: 'review', label: 'Course Review' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                tab === t.id ? 'bg-[#0F1E36] text-white' : 'bg-white border border-[#E5E0D8] text-[#5B6472] hover:text-[#0F1E36]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'lessons' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card-luxury p-4 space-y-4 h-fit">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-[#5B6472]">Curriculum</h3>
              {curriculum.map((mod, mIdx) => (
                <div key={mod._id} className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F1E36]">
                    {mIdx + 1}. {mod.title}
                  </p>
                  <div className="space-y-1">
                    {(mod.lessons || []).map((les) => {
                      const done = progress.completedLessons?.includes(les._id);
                      const isCurrent = activeLesson?._id === les._id;
                      return (
                        <button
                          key={les._id}
                          onClick={() => selectLesson(les._id)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2 cursor-pointer ${
                            isCurrent ? 'bg-[#1D4ED8] text-white' : 'hover:bg-[#F2EFE9] text-[#0F1E36]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-white' : 'text-emerald-600'}`} />
                          ) : (
                            <Circle className="w-4 h-4 shrink-0 opacity-60" />
                          )}
                          <span className="truncate">{les.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-2 card-luxury p-6 space-y-6">
              {activeLesson ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E0D8]">
                    <div>
                      <h2 className="text-2xl font-editorial">{activeLesson.title}</h2>
                      <p className="text-xs text-[#5B6472] mt-1">{activeLesson.durationMinutes} min</p>
                    </div>
                    <button
                      onClick={() => toggleComplete(activeLesson._id)}
                      className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer ${
                        progress.completedLessons?.includes(activeLesson._id)
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#0F1E36] text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {progress.completedLessons?.includes(activeLesson._id) ? 'Completed' : 'Mark as Complete'}
                    </button>
                  </div>

                  {activeLesson.videoUrl && (
                    <div className="p-4 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6472] mb-1">Video Lecture</p>
                      <a
                        href={activeLesson.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-[#1D4ED8] hover:underline break-all"
                      >
                        {activeLesson.videoUrl}
                      </a>
                    </div>
                  )}

                  <div className="prose prose-sm max-w-none text-[#0F1E36] whitespace-pre-line leading-relaxed">
                    {activeLesson.content || 'No text content provided for this lesson.'}
                  </div>

                  {lessonMaterials.length > 0 && (
                    <div className="pt-4 border-t border-[#E5E0D8]">
                      <h4 className="text-sm font-semibold mb-3">Learning Materials</h4>
                      <div className="space-y-2">
                        {lessonMaterials.map((mat) => (
                          <a
                            key={mat._id}
                            href={mat.fileUrl || mat.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between p-3 rounded-lg bg-[#FAF8F4] border border-[#E5E0D8] hover:border-[#1D4ED8] text-sm"
                          >
                            <span className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-[#1D4ED8]" />
                              {mat.title}
                            </span>
                            <Download className="w-4 h-4 text-[#5B6472]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-[#5B6472]">Select a lesson from the curriculum to begin.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'quizzes' && (
          <div className="space-y-4">
            {quizResult && (
              <div className="card-luxury p-5 border-l-4 border-l-[#1D4ED8]">
                <h3 className="font-semibold text-base">Quiz Result Recorded</h3>
                <p className="text-sm text-[#5B6472] mt-1">
                  Score: <strong>{quizResult.score}/{quizResult.totalMarks}</strong> ({quizResult.percentage}%) —{' '}
                  <span className={quizResult.passed ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                    {quizResult.passed ? 'PASSED' : 'NOT PASSED'}
                  </span>
                </p>
              </div>
            )}

            {activeAttempt ? (
              <div className="card-luxury p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
                  <h3 className="text-xl font-editorial">Active Quiz Attempt #{activeAttempt.attemptNumber}</h3>
                  <span className="text-xs text-[#5B6472] flex items-center gap-1">
                    <Clock className="w-4 h-4" /> Expires: {new Date(activeAttempt.expiresAt).toLocaleTimeString()}
                  </span>
                </div>
                {attemptQuestions.map((q, idx) => (
                  <div key={q._id} className="space-y-2.5">
                    <p className="font-medium text-sm">
                      {idx + 1}. {q.prompt} <span className="text-xs text-[#5B6472]">({q.points} pts)</span>
                    </p>
                    <div className="space-y-1.5 pl-4">
                      {q.options.map((opt, optIdx) => (
                        <label key={optIdx} className="flex items-center gap-2.5 text-sm cursor-pointer">
                          <input
                            type="radio"
                            name={`q-${q._id}`}
                            checked={answers[q._id] === optIdx}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q._id]: optIdx }))}
                          />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button
                  onClick={submitQuiz}
                  className="px-6 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
                >
                  Submit Quiz
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map((q) => (
                  <div key={q._id} className="card-luxury p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-base">{q.title}</h3>
                        <p className="text-xs text-[#5B6472]">
                          {q.durationMinutes} min • Pass: {q.passingMarks}% • Max Attempts: {q.maxAttempts}
                        </p>
                      </div>
                      <HelpCircle className="w-5 h-5 text-[#1D4ED8]" />
                    </div>
                    {q.myAttempts?.length > 0 && (
                      <p className="text-xs text-[#5B6472]">
                        Best/Latest: {q.myAttempts[0].percentage}% ({q.myAttempts[0].passed ? 'Passed' : 'Not Passed'}) • Attempts used: {q.myAttempts.length}/{q.maxAttempts}
                      </p>
                    )}
                    <button
                      onClick={() => startQuiz(q._id)}
                      disabled={(q.myAttempts?.length || 0) >= q.maxAttempts}
                      className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                    >
                      {(q.myAttempts?.length || 0) >= q.maxAttempts ? 'Max Attempts Reached' : 'Start Quiz'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'assignments' && (
          <div className="space-y-4">
            {subMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {subMsg}
              </div>
            )}
            {assignments.map((a) => (
              <div key={a._id} className="card-luxury p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-lg">{a.title}</h3>
                    <p className="text-xs text-[#5B6472]">
                      Due: {new Date(a.dueDate).toLocaleString()} • Max Marks: {a.maxMarks}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-[#F2EFE9]">
                    {a.mySubmission?.status || 'pending'}
                  </span>
                </div>
                <p className="text-sm text-[#5B6472] whitespace-pre-line">{a.description}</p>
                {a.mySubmission?.status === 'graded' ? (
                  <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm">
                    <p className="font-semibold text-emerald-900">
                      Grade: {a.mySubmission.marksObtained} / {a.maxMarks}
                    </p>
                    {a.mySubmission.feedback && <p className="text-emerald-800 mt-1">Feedback: {a.mySubmission.feedback}</p>}
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-[#E5E0D8]">
                    <textarea
                      rows={3}
                      placeholder="Write your submission response..."
                      value={subText[a._id] || ''}
                      onChange={(e) => setSubText((prev) => ({ ...prev, [a._id]: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="file"
                        onChange={(e) => setSubFile((prev) => ({ ...prev, [a._id]: e.target.files?.[0] }))}
                        className="text-xs"
                      />
                      <button
                        onClick={() => submitAssignment(a._id)}
                        className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                      >
                        Submit Assignment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'discussions' && (
          <div className="space-y-6">
            <form onSubmit={createDiscussion} className="card-luxury p-5 space-y-3">
              <h3 className="font-semibold text-sm">Start a Discussion</h3>
              <input
                type="text"
                required
                placeholder="Question or topic title"
                value={discTitle}
                onChange={(e) => setDiscTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="Share your question or insight..."
                value={discContent}
                onChange={(e) => setDiscContent(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-xs font-medium cursor-pointer">
                Post Thread
              </button>
            </form>

            <div className="space-y-4">
              {discussions.map((d) => (
                <div key={d._id} className="card-luxury p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-base">{d.title}</h4>
                      <p className="text-xs text-[#5B6472]">
                        By {d.author?.name} ({d.author?.role}) • {new Date(d.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleLike(d._id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E0D8] text-xs font-medium text-[#0F1E36] hover:bg-[#F2EFE9] cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>Helpful ({d.likes?.length || 0})</span>
                    </button>
                  </div>
                  <p className="text-sm text-[#0F1E36]">{d.content}</p>
                  <div className="pl-4 border-l-2 border-[#E5E0D8] space-y-2">
                    {(d.replies || []).map((r) => (
                      <div key={r._id} className="text-sm">
                        <span className="font-semibold">{r.author?.name}: </span>
                        <span className="text-[#5B6472]">{r.content}</span>
                      </div>
                    ))}
                  </div>
                  {!d.isLocked && (
                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyText[d._id] || ''}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [d._id]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E5E0D8] text-sm"
                      />
                      <button
                        onClick={() => postReply(d._id)}
                        className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'review' && (
          <form onSubmit={submitReview} className="card-luxury p-6 max-w-xl space-y-4">
            <h3 className="text-xl font-editorial">Rate & Review Course</h3>
            {reviewMsg && <p className="text-sm text-emerald-700">{reviewMsg}</p>}
            <div>
              <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#5B6472] mb-1">Review</label>
              <textarea
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your learning experience..."
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E0D8] text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#0F1E36] text-white text-sm font-medium cursor-pointer">
              Submit Review
            </button>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
