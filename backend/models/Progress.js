import mongoose from 'mongoose';

const activityItemSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['lesson_completed', 'quiz_attempted', 'assignment_submitted', 'course_enrolled', 'certificate_earned'],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    entityTitle: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const progressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    completedLessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lesson',
      },
    ],
    totalLessons: {
      type: Number,
      default: 0,
      min: 0,
    },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    lastAccessedLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
    activityHistory: {
      type: [activityItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

progressSchema.index({ student: 1, course: 1 }, { unique: true });

export const Progress = mongoose.model('Progress', progressSchema);
