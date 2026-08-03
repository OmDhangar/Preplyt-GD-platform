const Subscription = require('../models/Subscription');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Reusable middleware to verify that a student's active plan subscription
 * has a specific feature flag enabled (e.g. 'companyIntelAccess').
 * Admins and Instructors bypass this check.
 * 
 * @param {string} featureName - The name of the boolean feature flag on the Subscription model
 */
exports.requireFeature = (featureName) => {
  return asyncHandler(async (req, res, next) => {
    // Admins and instructors bypass plan restriction
    if (req.user.role !== 'student') {
      return next();
    }

    const subscription = await Subscription.findOne({ userId: req.user._id });
    if (!subscription || !subscription[featureName]) {
      return next(new AppError(`This action requires a subscription plan with ${featureName} enabled.`, 403));
    }

    next();
  });
};
