const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Account = require('../models/Account');

// Helper to get date range
const getDateRange = (period) => {
  const now = new Date();
  let start;
  switch (period) {
    case 'week':
      start = new Date(now);
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case '3months':
      start = new Date(now);
      start.setMonth(now.getMonth() - 3);
      break;
    case 'year':
      start = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return { start, end: now };
};

// @desc    Dashboard stats
// @route   GET /api/analytics/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Total income & expense (all time)
  const totals = await Transaction.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' },
      },
    },
  ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  totals.forEach((t) => {
    if (t._id === 'income') totalIncome = t.total;
    if (t._id === 'expense') totalExpenses = t.total;
  });

  const totalBalance = totalIncome - totalExpenses;

  // Current month expenses
  const monthExpenses = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type: 'expense',
        date: { $gte: monthStart },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const currentMonthExpenses = monthExpenses[0]?.total || 0;

  // Monthly budget (overall)
  const budget = await Budget.findOne({
    user: userId,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    category: null,
  });

  const monthlyBudget = budget?.amount || 0;
  const remainingBudget = Math.max(0, monthlyBudget - currentMonthExpenses);
  const budgetPercentage = monthlyBudget > 0
    ? Math.round((currentMonthExpenses / monthlyBudget) * 100)
    : 0;

  // Recent transactions
  const recentTransactions = await Transaction.find({ user: userId })
    .populate('category', 'name type icon color')
    .populate('account', 'name type')
    .sort({ date: -1 })
    .limit(8)
    .lean();

  // Account balances summary
  const accounts = await Account.find({ user: userId }).lean();

  res.status(200).json(
    new ApiResponse(200, {
      totalBalance,
      totalIncome,
      totalExpenses,
      monthlyBudget,
      remainingBudget,
      budgetPercentage,
      currentMonthExpenses,
      recentTransactions,
      accountCount: accounts.length,
    })
  );
});

// @desc    Income vs Expense over time
// @route   GET /api/analytics/income-expense
const getIncomeExpense = asyncHandler(async (req, res) => {
  const period = req.query.period || 'month';
  const { start, end } = getDateRange(period);
  const userId = req.user._id;

  const data = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          day: period === 'week' ? { $dayOfMonth: '$date' } : null,
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
  ]);

  res.status(200).json(new ApiResponse(200, { data, period }));
});

// @desc    Category breakdown
// @route   GET /api/analytics/category-breakdown
const getCategoryBreakdown = asyncHandler(async (req, res) => {
  const period = req.query.period || 'month';
  const type = req.query.type || 'expense';
  const { start, end } = getDateRange(period);
  const userId = req.user._id;

  const data = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type,
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: '$category' },
    {
      $project: {
        name: '$category.name',
        color: '$category.color',
        total: 1,
        count: 1,
      },
    },
    { $sort: { total: -1 } },
  ]);

  const grandTotal = data.reduce((sum, d) => sum + d.total, 0);

  res.status(200).json(
    new ApiResponse(200, {
      data,
      grandTotal,
      period,
      type,
    })
  );
});

// @desc    Spending trends
// @route   GET /api/analytics/trends
const getTrends = asyncHandler(async (req, res) => {
  const period = req.query.period || 'month';
  const { start, end } = getDateRange(period);
  const userId = req.user._id;

  const data = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type: 'expense',
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          day: { $dayOfMonth: '$date' },
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
  ]);

  res.status(200).json(new ApiResponse(200, { data, period }));
});

module.exports = {
  getDashboard,
  getIncomeExpense,
  getCategoryBreakdown,
  getTrends,
};
