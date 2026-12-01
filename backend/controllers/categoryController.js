import { Category } from '../models/Category.js';
import { Course } from '../models/Course.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const listCategories = asyncHandler(async (req, res) => {
  const showAll = req.user?.role === 'admin' && req.query.all === 'true';
  const query = showAll ? {} : { isActive: true };
  const categories = await Category.find(query).sort({ name: 1 }).lean();

  res.status(200).json({
    success: true,
    data: { categories },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description = '', icon = 'BookOpen' } = req.body;
  if (!name || !name.trim()) {
    throw new ApiError(400, 'Category name is required');
  }

  const slug = toSlug(name);
  const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
  if (existing) {
    throw new ApiError(409, 'Category already exists');
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    description,
    icon,
  });

  res.status(201).json({
    success: true,
    message: 'Category created',
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  if (req.body.name) {
    category.name = req.body.name.trim();
    category.slug = toSlug(req.body.name);
  }
  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.icon !== undefined) category.icon = req.body.icon;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;

  await category.save();
  res.status(200).json({
    success: true,
    message: 'Category updated',
    data: { category },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const inUse = await Course.exists({ category: id });
  if (inUse) {
    throw new ApiError(400, 'Cannot delete a category that has courses assigned');
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Category not found');
  }

  res.status(200).json({
    success: true,
    message: 'Category deleted',
  });
});
