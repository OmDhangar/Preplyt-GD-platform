const Subscription = require('../models/Subscription');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

// ── GET /api/subscriptions/me ──────────────────────────────────────────────────
exports.getSubsMe = asyncHandler(async (req, res, next) => {
  let subscription = await Subscription.findOne({ userId: req.user._id });
  
  if (!subscription) {
    // If user has no subscription, return a mock free_trial with 0 credits
    subscription = {
      userId: req.user._id,
      planKey: 'free_trial',
      gdCredits: 0,
      piCredits: 0,
      resumeReviewCredits: 0,
      companyIntelAccess: false,
      priorityBooking: false,
      extendedQaAccess: false,
    };
  }

  success(res, { subscription }, 'Current user subscription retrieved successfully');
});
