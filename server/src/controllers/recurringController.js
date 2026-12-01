const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const RecurringTransaction = require('../models/RecurringTransaction');
const Category = require('../models/Category');
const Account = require('../models/Account');

const ensureOwnership = (resource, userId) => {
  if (!resource) throw new ApiError(404, 'Recurring transaction not found');
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'Not authorized');
  }
};

const createRecurring = asyncHandler(async (req, res) => {
  const { type, amount, category, account, note, frequency, startDate, endDate } = req.body;

  const cat = await Category.findById(category);
  if (!cat || cat.user.toString() !== req.user.id) {
    throw new ApiError(400, 'Invalid category');
  }
  const acc = await Account.findById(account);
  if (!acc || acc.user.toString() !== req.user.id) {
    throw new ApiError(400, 'Invalid account');
  }

  const start = startDate ? new Date(startDate) : new Date();
  const recurring = await RecurringTransaction.create({
    user: req.user.id,
    type,
    amount: parseFloat(amount),
    category,
    account,
    note: note || '',
    frequency,
    startDate: start,
    nextOccurrence: start,
    endDate: endDate ? new Date(endDate) : null,
  });

  const populated = await RecurringTransaction.findById(recurring._id)
    .populate('category', 'name type color')
    .populate('account', 'name type');

  res.status(201).json(new ApiResponse(201, { recurring: populated }, 'Recurring transaction created'));
});

const getRecurring = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.active !== undefined) {
    filter.isActive = req.query.active === 'true';
  }

  const recurrings = await RecurringTransaction.find(filter)
    .populate('category', 'name type color')
    .populate('account', 'name type')
    .sort({ nextOccurrence: 1 });

  res.status(200).json(new ApiResponse(200, { recurrings }));
});

const updateRecurring = asyncHandler(async (req, res) => {
  let recurring = await RecurringTransaction.findById(req.params.id);
  ensureOwnership(recurring, req.user.id);

  const fields = ['amount', 'note', 'frequency', 'isActive', 'endDate'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) recurring[f] = req.body[f];
  });
  if (req.body.amount) recurring.amount = parseFloat(req.body.amount);

  await recurring.save();

  const populated = await RecurringTransaction.findById(recurring._id)
    .populate('category', 'name type color')
    .populate('account', 'name type');

  res.status(200).json(new ApiResponse(200, { recurring: populated }, 'Updated'));
});

const deleteRecurring = asyncHandler(async (req, res) => {
  const recurring = await RecurringTransaction.findById(req.params.id);
  ensureOwnership(recurring, req.user.id);
  await recurring.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Deleted'));
});

module.exports = { createRecurring, getRecurring, updateRecurring, deleteRecurring };
