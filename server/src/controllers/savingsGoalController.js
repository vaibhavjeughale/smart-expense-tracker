const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const SavingsGoal = require('../models/SavingsGoal');

const ensureOwnership = (resource, userId) => {
  if (!resource) throw new ApiError(404, 'Savings goal not found');
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'Not authorized');
  }
};

const createGoal = asyncHandler(async (req, res) => {
  const { name, targetAmount, currentAmount, targetDate, description, color } = req.body;
  if (!name || !targetAmount) {
    throw new ApiError(400, 'Name and target amount are required');
  }

  const goal = await SavingsGoal.create({
    user: req.user.id,
    name: name.trim(),
    targetAmount: parseFloat(targetAmount),
    currentAmount: parseFloat(currentAmount) || 0,
    targetDate: targetDate || null,
    description: description || '',
    color: color || '#6366f1',
  });

  res.status(201).json(new ApiResponse(201, { goal }, 'Savings goal created'));
});

const getGoals = asyncHandler(async (req, res) => {
  const goals = await SavingsGoal.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, { goals }));
});

const updateGoal = asyncHandler(async (req, res) => {
  let goal = await SavingsGoal.findById(req.params.id);
  ensureOwnership(goal, req.user.id);

  const { name, targetAmount, currentAmount, targetDate, description, color } = req.body;
  if (name) goal.name = name.trim();
  if (targetAmount !== undefined) goal.targetAmount = parseFloat(targetAmount);
  if (currentAmount !== undefined) {
    goal.currentAmount = parseFloat(currentAmount);
    if (goal.currentAmount >= goal.targetAmount) {
      goal.isCompleted = true;
    }
  }
  if (targetDate !== undefined) goal.targetDate = targetDate;
  if (description !== undefined) goal.description = description;
  if (color) goal.color = color;

  await goal.save();
  res.status(200).json(new ApiResponse(200, { goal }, 'Goal updated'));
});

const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await SavingsGoal.findById(req.params.id);
  ensureOwnership(goal, req.user.id);
  await goal.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Goal deleted'));
});

module.exports = { createGoal, getGoals, updateGoal, deleteGoal };
