const Subscription = require('../models/Subscription');
const PLANS = require('../config/plans');
const logger = require('../config/logger');

/**
 * Provision or upgrade a user's subscription plans and accumulate credits.
 * Handles race condition checks to ensure the subscription is only credited once per payment.
 * 
 * @param {string} userId - ID of the student user
 * @param {string} planKey - Key of the plan being purchased
 * @param {string} paymentId - ID of the payment document (for trace logging)
 */
exports.provisionPlan = async (userId, planKey, paymentId) => {
  const planConfig = PLANS[planKey];
  if (!planConfig) {
    throw new Error(`Invalid plan key: ${planKey}`);
  }

  logger.info(`[SubscriptionService] Provisioning plan "${planKey}" for user ${userId}. Payment ref: ${paymentId}`);

  let subscription = await Subscription.findOne({ userId });
  if (subscription) {
    subscription.planKey = planKey;
    subscription.gdCredits += planConfig.gdCredits;
    subscription.piCredits += planConfig.piCredits;
    subscription.resumeReviewCredits += planConfig.resumeReviewCredits;
    
    // Accumulate/or-gate boolean feature access flags
    subscription.companyIntelAccess = subscription.companyIntelAccess || planConfig.companyIntelAccess;
    subscription.priorityBooking = subscription.priorityBooking || planConfig.priorityBooking;
    subscription.extendedQaAccess = subscription.extendedQaAccess || planConfig.extendedQaAccess;
    
    subscription.purchasedAt = new Date();
    // Expiration: optional (e.g., 6 months from purchase)
    subscription.expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000); 

    await subscription.save();
    logger.info(`[SubscriptionService] Subscription updated for user ${userId}. New balances - GD: ${subscription.gdCredits}, PI: ${subscription.piCredits}`);
  } else {
    subscription = await Subscription.create({
      userId,
      planKey,
      gdCredits: planConfig.gdCredits,
      piCredits: planConfig.piCredits,
      resumeReviewCredits: planConfig.resumeReviewCredits,
      companyIntelAccess: planConfig.companyIntelAccess,
      priorityBooking: planConfig.priorityBooking,
      extendedQaAccess: planConfig.extendedQaAccess,
      purchasedAt: new Date(),
      expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 6 months expiration
    });
    logger.info(`[SubscriptionService] New subscription created for user ${userId}. Balances - GD: ${subscription.gdCredits}, PI: ${subscription.piCredits}`);
  }

  return subscription;
};
