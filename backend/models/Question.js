import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Option text is required'],
      trim: true,
    },
    isCorrect: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['multiple_choice', 'true_false'],
      required: true,
      default: 'multiple_choice',
    },
    prompt: {
      type: String,
      required: [true, 'Question prompt is required'],
      trim: true,
      maxlength: [2000, 'Question prompt cannot exceed 2000 characters'],
    },
    options: {
      type: [optionSchema],
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length >= 2 && opts.some((o) => o.isCorrect),
        message: 'A question must have at least 2 options and at least 1 correct answer',
      },
    },
    points: {
      type: Number,
      required: true,
      min: [1, 'Points must be at least 1'],
      default: 1,
    },
    explanation: {
      type: String,
      maxlength: [1000, 'Explanation cannot exceed 1000 characters'],
      default: '',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ quiz: 1, order: 1 });

export const Question = mongoose.model('Question', questionSchema);
