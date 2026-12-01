const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

const ensureOwnership = (resource, userId) => {
  if (!resource) throw new ApiError(404, 'Budget not found');
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'Not authorized');
  }
};

const createBudget = asyncHandler(async (req, res) => {
  const { amount, month, year, category } = req.body;
  if (!amount || !month || !year) {
    throw new ApiError(400, 'Amount, month and year are required');
  }

  const existing = await Budget.findOne({
    user: req.user.id,
    month,
    year,
    category: category || null,
  });
  if (existing) {
    throw new ApiError(400, 'Budget already exists for this period/category');
  }

  const budget = await Budget.create({
    user: req.user.id,
    amount: parseFloat(amount),
    month: parseInt(month),
    year: parseInt(year),
    category: category || null,
  });

  res.status(201).json(new ApiResponse(201, { budget }, 'Budget created'));
});

const getBudgets = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.year) filter.year = parseInt(req.query.year);
  if (req.query.month) filter.month = parseInt(req.query.month);

  const budgets = await Budget.find(filter)
    .populate('category', 'name type color')
    .sort({ year: -1, month: -1 });

  // Calculate spent for each
  const budgetsWithSpent = await Promise.all(
    budgets.map(async (b) => {
      const start = new Date(b.year, b.month - 1, 1);
      const end = new Date(b.year, b.month, 0, 23, 59, 59, 999);

      const match = {
        user: req.user._id,
        type: 'expense',
        date: { $gte: start, $lte: end },
      };
      if (b.category) match.category = b.category._id || b.category;

      const result = await Transaction.aggregate([
        { $match: match },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);

      const spent = result[0]?.total || 0;
      const obj = b.toObject();
      obj.spent = spent;
      obj.remaining = Math.max(0, b.amount - spent);
      obj.percentage = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
      return obj;
    })
  );

  res.status(200).json(new ApiResponse(200, { budgets: budgetsWithSpent }));
});

const updateBudget = asyncHandler(async (req, res) => {
  let budget = await Budget.findById(req.params.id);
  ensureOwnership(budget, req.user.id);

  if (req.body.amount !== undefined) budget.amount = parseFloat(req.body.amount);
  await budget.save();

  res.status(200).json(new ApiResponse(200, { budget }, 'Budget updated'));
});

const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findById(req.params.id);
  ensureOwnership(budget, req.user.id);
  await budget.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Budget deleted'));
});

module.exports = { createBudget, getBudgets, updateBudget, deleteBudget };
