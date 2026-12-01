import mongoose from 'mongoose';

const courseModuleSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Module title is required'],
      trim: true,
      maxlength: [160, 'Module title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      maxlength: [1000, 'Module description cannot exceed 1000 characters'],
      default: '',
    },
    order: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

courseModuleSchema.index({ course: 1, order: 1 });

export const CourseModule = mongoose.model('CourseModule', courseModuleSchema);
