import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    publicId: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: '' },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseModule',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      maxlength: [160, 'Assignment title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Assignment description is required'],
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    instructions: {
      type: String,
      maxlength: [4000, 'Instructions cannot exceed 4000 characters'],
      default: '',
    },
    maxMarks: {
      type: Number,
      required: true,
      min: [1, 'Max marks must be at least 1'],
      default: 100,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

assignmentSchema.index({ course: 1, dueDate: 1 });

export const Assignment = mongoose.model('Assignment', assignmentSchema);
