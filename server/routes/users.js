const router = require('express').Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// Managers the current user can pick as an approver.
router.get('/managers', protect, asyncHandler(async (req, res) => {
  const managers = await User.find({ role: 'manager', _id: { $ne: req.user._id } }).select('name email').sort('name');
  res.json({ managers });
}));

module.exports = router;
