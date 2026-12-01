const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const Transaction = require('../models/Transaction');
const Account = require('../models/Account');
const Category = require('../models/Category');

// Helper to ensure ownership
const ensureOwnership = (resource, userId, resourceName = 'Resource') => {
  if (!resource) {
    throw new ApiError(404, `${resourceName} not found`);
  }
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, `Not authorized to access this ${resourceName.toLowerCase()}`);
  }
};

// @desc    Create transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = asyncHandler(async (req, res) => {
  const { type, amount, category, account, note, date, isRecurring } = req.body;

  // Validate category belongs to user and matches type
  const cat = await Category.findById(category);
  ensureOwnership(cat, req.user.id, 'Category');
  if (cat.type !== type) {
    throw new ApiError(400, `Category type (${cat.type}) does not match transaction type (${type})`);
  }

  // Validate account belongs to user
  const acc = await Account.findById(account);
  ensureOwnership(acc, req.user.id, 'Account');

  const transaction = await Transaction.create({
    user: req.user.id,
    type,
    amount: parseFloat(amount),
    category,
    account,
    note: note || '',
    date: date ? new Date(date) : new Date(),
    isRecurring: !!isRecurring,
  });

  const populated = await Transaction.findById(transaction._id)
    .populate('category', 'name type icon color')
    .populate('account', 'name type color');

  res.status(201).json(new ApiResponse(201, { transaction: populated }, 'Transaction created'));
});

// @desc    Get transactions (paginated + filters)
// @route   GET /api/transactions
// @access  Private
const getTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: req.user.id };

  // Type filter
  if (req.query.type && ['income', 'expense'].includes(req.query.type)) {
    filter.type = req.query.type;
  }

  // Category filter
  if (req.query.category) {
    filter.category = req.query.category;
  }

  // Account filter
  if (req.query.account) {
    filter.account = req.query.account;
  }

  // Date range
  if (req.query.startDate || req.query.endDate) {
    filter.date = {};
    if (req.query.startDate) {
      filter.date.$gte = new Date(req.query.startDate);
    }
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  // Amount range
  if (req.query.minAmount || req.query.maxAmount) {
    filter.amount = {};
    if (req.query.minAmount) filter.amount.$gte = parseFloat(req.query.minAmount);
    if (req.query.maxAmount) filter.amount.$lte = parseFloat(req.query.maxAmount);
  }

  // Search (note, or amount as string)
  if (req.query.search) {
    const search = req.query.search.trim();
    const orConditions = [
      { note: { $regex: search, $options: 'i' } },
    ];
    // If search looks like a number, also search amount
    const num = parseFloat(search);
    if (!isNaN(num)) {
      orConditions.push({ amount: num });
    }
    filter.$or = orConditions;
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('category', 'name type icon color')
      .populate('account', 'name type color')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    })
  );
});

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
const getTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id)
    .populate('category', 'name type icon color')
    .populate('account', 'name type color');

  ensureOwnership(transaction, req.user.id, 'Transaction');

  res.status(200).json(new ApiResponse(200, { transaction }));
});

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = asyncHandler(async (req, res) => {
  let transaction = await Transaction.findById(req.params.id);
  ensureOwnership(transaction, req.user.id, 'Transaction');

  const { type, amount, category, account, note, date } = req.body;

  if (category) {
    const cat = await Category.findById(category);
    ensureOwnership(cat, req.user.id, 'Category');
    if (type && cat.type !== type) {
      throw new ApiError(400, 'Category type does not match transaction type');
    }
    transaction.category = category;
  }

  if (account) {
    const acc = await Account.findById(account);
    ensureOwnership(acc, req.user.id, 'Account');
    transaction.account = account;
  }

  if (type) transaction.type = type;
  if (amount !== undefined) transaction.amount = parseFloat(amount);
  if (note !== undefined) transaction.note = note;
  if (date) transaction.date = new Date(date);

  await transaction.save();

  const populated = await Transaction.findById(transaction._id)
    .populate('category', 'name type icon color')
    .populate('account', 'name type color');

  res.status(200).json(new ApiResponse(200, { transaction: populated }, 'Transaction updated'));
});

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);
  ensureOwnership(transaction, req.user.id, 'Transaction');

  await transaction.deleteOne();

  res.status(200).json(new ApiResponse(200, null, 'Transaction deleted'));
});

// @desc    Export transactions as CSV
// @route   GET /api/transactions/export
// @access  Private
const exportTransactions = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };

  if (req.query.type && ['income', 'expense'].includes(req.query.type)) {
    filter.type = req.query.type;
  }
  if (req.query.category) filter.category = req.query.category;
  if (req.query.account) filter.account = req.query.account;

  if (req.query.startDate || req.query.endDate) {
    filter.date = {};
    if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (req.query.minAmount || req.query.maxAmount) {
    filter.amount = {};
    if (req.query.minAmount) filter.amount.$gte = parseFloat(req.query.minAmount);
    if (req.query.maxAmount) filter.amount.$lte = parseFloat(req.query.maxAmount);
  }

  if (req.query.search) {
    const search = req.query.search.trim();
    filter.$or = [{ note: { $regex: search, $options: 'i' } }];
    const num = parseFloat(search);
    if (!isNaN(num)) filter.$or.push({ amount: num });
  }

  const transactions = await Transaction.find(filter)
    .populate('category', 'name')
    .populate('account', 'name')
    .sort({ date: -1 })
    .lean();

  // Build CSV
  const escapeCSV = (val) => {
    if (val == null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = 'Date,Type,Category,Account,Amount,Note\n';
  const rows = transactions.map((t) => {
    const dateStr = new Date(t.date).toISOString().split('T')[0];
    return [
      dateStr,
      t.type,
      t.category?.name || '',
      t.account?.name || '',
      t.amount,
      t.note || '',
    ]
      .map(escapeCSV)
      .join(',');
  });

  const csv = header + rows.join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
  res.status(200).send(csv);
});

module.exports = {
  createTransaction,
  getTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactions,
};
