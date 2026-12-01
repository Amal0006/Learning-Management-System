import { Quiz } from '../models/Quiz.js';
import { Question } from '../models/Question.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { Enrollment } from '../models/Enrollment.js';
import { Progress } from '../models/Progress.js';
import { Notification } from '../models/Notification.js';
import { Course } from '../models/Course.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertCourseAccess } from './courseController.js';

const recalculateQuizTotalMarks = async (quizId) => {
  const questions = await Question.find({ quiz: quizId }).select('points').lean();
  const totalMarks = questions.reduce((sum, q) => sum + (q.points || 1), 0);
  await Quiz.findByIdAndUpdate(quizId, { totalMarks });
  return totalMarks;
};

const stripAnswers = (questionDoc) => ({
  _id: questionDoc._id,
  type: questionDoc.type,
  prompt: questionDoc.prompt,
  points: questionDoc.points,
  order: questionDoc.order,
  options: (questionDoc.options || []).map((opt) => ({ text: opt.text })),
});

export const createQuiz = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.courseId, req.user);
  const {
    title,
    description = '',
    moduleId = null,
    durationMinutes = 20,
    passingMarks = 50,
    maxAttempts = 2,
    shuffleQuestions = false,
    isPublished = false,
    scheduledAt = null,
    dueAt = null,
  } = req.body;

  if (!title?.trim()) throw new ApiError(400, 'Quiz title is required');

  const quiz = await Quiz.create({
    course: course._id,
    module: moduleId || null,
    createdBy: req.user._id,
    title: title.trim(),
    description,
    durationMinutes,
    passingMarks,
    maxAttempts,
    shuffleQuestions,
    isPublished,
    scheduledAt,
    dueAt,
  });

  res.status(201).json({ success: true, data: { quiz } });
});

export const listCourseQuizzes = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ApiError(404, 'Course not found');

  const isAdmin = req.user.role === 'admin';
  const isOwner = course.instructor.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    const enrolled = await Enrollment.exists({
      student: req.user._id,
      course: courseId,
      status: { $in: ['active', 'completed'] },
    });
    if (!enrolled) throw new ApiError(403, 'Enroll in this course to view quizzes');
  }

  const query = { course: courseId };
  if (!isAdmin && !isOwner) query.isPublished = true;

  const quizzes = await Quiz.find(query).sort({ createdAt: -1 }).lean();

  if (req.user.role === 'student') {
    const attempts = await QuizAttempt.find({ course: courseId, student: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    const attemptsByQuiz = new Map();
    for (const att of attempts) {
      const k = att.quiz.toString();
      if (!attemptsByQuiz.has(k)) attemptsByQuiz.set(k, []);
      attemptsByQuiz.get(k).push(att);
    }
    const enriched = quizzes.map((q) => ({
      ...q,
      myAttempts: attemptsByQuiz.get(q._id.toString()) || [],
    }));
    return res.status(200).json({ success: true, data: { quizzes: enriched } });
  }

  res.status(200).json({ success: true, data: { quizzes } });
});

export const getQuizDetails = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz) throw new ApiError(404, 'Quiz not found');

  const course = await Course.findById(quiz.course).lean();
  const isAdmin = req.user.role === 'admin';
  const isOwner = course?.instructor.toString() === req.user._id.toString();

  if (isAdmin || isOwner) {
    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 }).lean();
    return res.status(200).json({ success: true, data: { quiz, questions } });
  }

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: quiz.course,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled || !quiz.isPublished) {
    throw new ApiError(403, 'You do not have access to this quiz');
  }

  const [questionCount, myAttempts] = await Promise.all([
    Question.countDocuments({ quiz: quiz._id }),
    QuizAttempt.find({ quiz: quiz._id, student: req.user._id }).sort({ attemptNumber: -1 }).lean(),
  ]);

  res.status(200).json({
    success: true,
    data: { quiz, questionCount, myAttempts },
  });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, 'Quiz not found');
  await assertCourseAccess(quiz.course, req.user);

  const allowed = [
    'title',
    'description',
    'durationMinutes',
    'passingMarks',
    'maxAttempts',
    'shuffleQuestions',
    'isPublished',
    'scheduledAt',
    'dueAt',
  ];
  for (const field of allowed) {
    if (req.body[field] !== undefined) quiz[field] = req.body[field];
  }
  await quiz.save();

  res.status(200).json({ success: true, data: { quiz } });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new ApiError(404, 'Quiz not found');
  await assertCourseAccess(quiz.course, req.user);

  await Promise.all([
    Question.deleteMany({ quiz: quiz._id }),
    QuizAttempt.deleteMany({ quiz: quiz._id }),
    Quiz.findByIdAndDelete(quiz._id),
  ]);

  res.status(200).json({ success: true, message: 'Quiz deleted' });
});

export const addQuestion = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) throw new ApiError(404, 'Quiz not found');
  await assertCourseAccess(quiz.course, req.user);

  const count = await Question.countDocuments({ quiz: quiz._id });
  const question = await Question.create({
    quiz: quiz._id,
    type: req.body.type || 'multiple_choice',
    prompt: req.body.prompt,
    options: req.body.options,
    points: req.body.points || 1,
    explanation: req.body.explanation || '',
    order: req.body.order !== undefined ? req.body.order : count,
  });

  const totalMarks = await recalculateQuizTotalMarks(quiz._id);
  res.status(201).json({ success: true, data: { question, totalMarks } });
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');
  const quiz = await Quiz.findById(question.quiz);
  await assertCourseAccess(quiz.course, req.user);

  const allowed = ['type', 'prompt', 'options', 'points', 'explanation', 'order'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) question[key] = req.body[key];
  }
  await question.save();
  const totalMarks = await recalculateQuizTotalMarks(quiz._id);

  res.status(200).json({ success: true, data: { question, totalMarks } });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');
  const quiz = await Quiz.findById(question.quiz);
  await assertCourseAccess(quiz.course, req.user);

  await Question.findByIdAndDelete(question._id);
  const totalMarks = await recalculateQuizTotalMarks(quiz._id);

  res.status(200).json({ success: true, message: 'Question deleted', data: { totalMarks } });
});

export const startQuizAttempt = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz || !quiz.isPublished) {
    throw new ApiError(404, 'Published quiz not found');
  }

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: quiz.course,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled) {
    throw new ApiError(403, 'You must be enrolled in this course to attempt this quiz');
  }

  const existingInProgress = await QuizAttempt.findOne({
    quiz: quiz._id,
    student: req.user._id,
    status: 'in_progress',
  });

  if (existingInProgress) {
    if (new Date() <= existingInProgress.expiresAt) {
      const questions = await Question.find({ _id: { $in: existingInProgress.questionOrder } }).lean();
      const qMap = new Map(questions.map((q) => [q._id.toString(), stripAnswers(q)]));
      const ordered = existingInProgress.questionOrder.map((id) => qMap.get(id.toString())).filter(Boolean);
      return res.status(200).json({
        success: true,
        data: { attempt: existingInProgress, questions: ordered },
      });
    }
    existingInProgress.status = 'expired';
    await existingInProgress.save();
  }

  const attemptsCount = await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.user._id });
  if (attemptsCount >= quiz.maxAttempts) {
    throw new ApiError(400, `Maximum attempts (${quiz.maxAttempts}) reached for this quiz`);
  }

  let questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 }).lean();
  if (questions.length === 0) {
    throw new ApiError(400, 'This quiz has no questions yet');
  }

  if (quiz.shuffleQuestions) {
    questions = [...questions].sort(() => Math.random() - 0.5);
  }

  const expiresAt = new Date(Date.now() + quiz.durationMinutes * 60 * 1000);
  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    course: quiz.course,
    student: req.user._id,
    attemptNumber: attemptsCount + 1,
    status: 'in_progress',
    questionOrder: questions.map((q) => q._id),
    expiresAt,
    totalMarks: quiz.totalMarks || questions.reduce((s, q) => s + q.points, 0),
  });

  res.status(201).json({
    success: true,
    data: {
      attempt,
      questions: questions.map(stripAnswers),
    },
  });
});

export const submitQuizAttempt = asyncHandler(async (req, res) => {
  const attempt = await QuizAttempt.findById(req.params.attemptId);
  if (!attempt) throw new ApiError(404, 'Quiz attempt not found');

  if (attempt.student.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You cannot submit another student’s attempt');
  }

  if (attempt.status !== 'in_progress') {
    throw new ApiError(400, `Attempt is already ${attempt.status}`);
  }

  const now = new Date();
  const isExpired = now > new Date(attempt.expiresAt.getTime() + 15000); // 15s network grace

  const quiz = await Quiz.findById(attempt.quiz).lean();
  const questions = await Question.find({ quiz: attempt.quiz }).lean();
  const qMap = new Map(questions.map((q) => [q._id.toString(), q]));

  const submittedMap = new Map(
    (req.body.answers || []).map((a) => [String(a.questionId), a.selectedOptionIndex])
  );

  let score = 0;
  let totalMarks = 0;
  const gradedAnswers = [];

  for (const qId of attempt.questionOrder) {
    const question = qMap.get(qId.toString());
    if (!question) continue;
    totalMarks += question.points;

    const selectedIdx = submittedMap.has(qId.toString()) ? submittedMap.get(qId.toString()) : null;
    const selectedOpt =
      selectedIdx !== null && selectedIdx >= 0 && selectedIdx < question.options.length
        ? question.options[selectedIdx]
        : null;

    const isCorrect = Boolean(selectedOpt?.isCorrect);
    const pointsEarned = isCorrect ? question.points : 0;
    score += pointsEarned;

    gradedAnswers.push({
      question: question._id,
      selectedOptionIndex: selectedIdx,
      isCorrect,
      pointsEarned,
    });
  }

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
  const passed = !isExpired && percentage >= (quiz?.passingMarks ?? 50);

  attempt.answers = gradedAnswers;
  attempt.score = score;
  attempt.totalMarks = totalMarks;
  attempt.percentage = percentage;
  attempt.passed = passed;
  attempt.submittedAt = now;
  attempt.status = isExpired ? 'expired' : 'submitted';

  await attempt.save();

  await Progress.findOneAndUpdate(
    { student: req.user._id, course: attempt.course },
    {
      $set: { lastAccessedAt: now },
      $push: {
        activityHistory: {
          action: 'quiz_attempted',
          entityId: quiz._id,
          entityTitle: `${quiz.title} (${percentage}%)`,
        },
      },
    }
  );

  await Notification.create({
    recipient: req.user._id,
    type: 'quiz',
    title: `Quiz Result: ${quiz.title}`,
    message: `You scored ${score}/${totalMarks} (${percentage}%) — ${passed ? 'Passed' : 'Not Passed'}.`,
    link: `/courses/${attempt.course}`,
  });

  res.status(200).json({
    success: true,
    message: isExpired ? 'Quiz time expired; submitted answers were recorded.' : 'Quiz submitted successfully',
    data: { attempt },
  });
});
