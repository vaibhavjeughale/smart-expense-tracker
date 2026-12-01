const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

const ensureOwnership = (resource, userId) => {
  if (!resource) throw new ApiError(404, 'Account not found');
  if (resource.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'Not authorized to access this account');
  }
};

const createAccount = asyncHandler(async (req, res) => {
  const { name, type, openingBalance, color } = req.body;
  const account = await Account.create({
    user: req.user.id,
    name,
    type: type || 'cash',
    openingBalance: openingBalance || 0,
    color: color || '#6366f1',
  });
  res.status(201).json(new ApiResponse(201, { account }, 'Account created'));
});

const getAccounts = asyncHandler(async (req, res) => {
  const accounts = await Account.find({ user: req.user.id }).sort({ createdAt: 1 });

  // Calculate balances from transactions
  const accountsWithBalance = await Promise.all(
    accounts.map(async (acc) => {
      const result = await Transaction.aggregate([
        { $match: { user: req.user._id, account: acc._id } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
          },
        },
      ]);

      let income = 0;
      let expense = 0;
      result.forEach((r) => {
        if (r._id === 'income') income = r.total;
        if (r._id === 'expense') expense = r.total;
      });

      const balance = (acc.openingBalance || 0) + income - expense;
      const obj = acc.toObject();
      obj.balance = balance;
      return obj;
    })
  );

  const totalBalance = accountsWithBalance.reduce((sum, a) => sum + a.balance, 0);

  res.status(200).json(
    new ApiResponse(200, { accounts: accountsWithBalance, totalBalance })
  );
});

const getAccount = asyncHandler(async (req, res) => {
  const account = await Account.findById(req.params.id);
  ensureOwnership(account, req.user.id);
  res.status(200).json(new ApiResponse(200, { account }));
});

const updateAccount = asyncHandler(async (req, res) => {
  let account = await Account.findById(req.params.id);
  ensureOwnership(account, req.user.id);

  const { name, type, openingBalance, color } = req.body;
  if (name) account.name = name;
  if (type) account.type = type;
  if (openingBalance !== undefined) account.openingBalance = openingBalance;
  if (color) account.color = color;

  await account.save();
  res.status(200).json(new ApiResponse(200, { account }, 'Account updated'));
});

const deleteAccount = asyncHandler(async (req, res) => {
  const account = await Account.findById(req.params.id);
  ensureOwnership(account, req.user.id);

  const txCount = await Transaction.countDocuments({ account: account._id });
  if (txCount > 0) {
    throw new ApiError(400, 'Cannot delete account with existing transactions. Reassign or delete them first.');
  }

  await account.deleteOne();
  res.status(200).json(new ApiResponse(200, null, 'Account deleted'));
});

module.exports = { createAccount, getAccounts, getAccount, updateAccount, deleteAccount };
