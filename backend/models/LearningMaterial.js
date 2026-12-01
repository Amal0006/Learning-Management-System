import mongoose from 'mongoose';

const learningMaterialSchema = new mongoose.Schema(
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
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Material title is required'],
      trim: true,
      maxlength: [160, 'Material title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    type: {
      type: String,
      enum: ['pdf', 'video', 'presentation', 'notes', 'resource'],
      required: true,
    },
    fileUrl: {
      type: String,
      default: '',
    },
    publicId: {
      type: String,
      default: '',
    },
    resourceType: {
      type: String,
      default: 'auto',
    },
    externalUrl: {
      type: String,
      default: '',
    },
    fileName: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number,
      default: 0,
      min: 0,
    },
    mimeType: {
      type: String,
      default: '',
    },
    isDownloadable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

learningMaterialSchema.index({ course: 1, lesson: 1, createdAt: -1 });

export const LearningMaterial = mongoose.model('LearningMaterial', learningMaterialSchema);
