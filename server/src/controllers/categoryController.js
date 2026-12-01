const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');

const ensureOwnership = (resource, userId) => {
  if (!resource) throw new ApiError(404, 'Category not found');
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'Not authorized');
  }
};

const createCategory = asyncHandler(async (req, res) => {
  const { name, type, icon, color } = req.body;
  if (!name || !type) throw new ApiError(400, 'Name and type are required');

  const exists = await Category.findOne({ user: req.user.id, name: name.trim(), type });
  if (exists) throw new ApiError(400, 'Category already exists');

  const category = await Category.create({
    user: req.user.id,
    name: name.trim(),
    type,
    icon: icon || 'tag',
    color: color || '#6366f1',
  });

  res.status(201).json(new ApiResponse(201, { category }, 'Category created'));
});

const getCategories = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.type) filter.type = req.query.type;

  const categories = await Category.find(filter).sort({ isDefault: -1, name: 1 });
  res.status(200).json(new ApiResponse(200, { categories }));
});

const updateCategory = asyncHandler(async (req, res) => {
  let category = await Category.findById(req.params.id);
  ensureOwnership(category, req.user.id);

  if (category.isDefault) {
    throw new ApiError(400, 'Cannot edit default categories');
  }

  const { name, icon, color } = req.body;
  if (name) category.name = name.trim();
  if (icon) category.icon = icon;
  if (color) category.color = color;

  await category.save();
  res.status(200).json(new ApiResponse(200, { category }, 'Category updated'));
});

const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  ensureOwnership(category, req.user.id);

  if (category.isDefault) {
    throw new ApiError(400, 'Cannot delete default categories');
  }

  const txCount = await Transaction.countDocuments({ category: category._id });
  if (txCount > 0) {
    throw new ApiError(400, 'Cannot delete category with existing transactions');
  }

  await category.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Category deleted'));
});

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };
