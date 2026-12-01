const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/apiResponse');
const User = require('../models/User');
const Category = require('../models/Category');
const Account = require('../models/Account');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);

  const cookieOptions = {
    expires: new Date(
      Date.now() + (parseInt(process.env.JWT_COOKIE_EXPIRE) || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json(
      new ApiResponse(statusCode, {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
        token,
      }, statusCode === 201 ? 'Registered successfully' : 'Logged in successfully')
    );
};

// Seed default categories and a default cash account for new users
const seedDefaults = async (userId) => {
  const defaultExpenseCategories = [
    'Food', 'Travel', 'Shopping', 'Bills', 'Rent',
    'Entertainment', 'Health', 'Education', 'Subscription', 'Other',
  ];
  const defaultIncomeCategories = [
    'Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other',
  ];

  const expenseCats = defaultExpenseCategories.map((name) => ({
    user: userId,
    name,
    type: 'expense',
    isDefault: true,
  }));
  const incomeCats = defaultIncomeCategories.map((name) => ({
    user: userId,
    name,
    type: 'income',
    isDefault: true,
  }));

  await Category.insertMany([...expenseCats, ...incomeCats]);

  await Account.create({
    user: userId,
    name: 'Cash',
    type: 'cash',
    openingBalance: 0,
    isDefault: true,
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Please provide name, email and password');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(400, 'User already exists with this email');
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
  });

  // Seed defaults
  await seedDefaults(user._id);

  sendTokenResponse(user, 201, res);
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Please provide email and password');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  sendTokenResponse(user, 200, res);
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  res.status(200).json(new ApiResponse(200, { user }));
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};
