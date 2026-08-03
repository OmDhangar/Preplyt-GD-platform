const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    planKey: {
      type: String,
      enum: ['starter', 'placement_crack', 'pro', 'single_gd', 'free_trial'],
      required: true,
    },
    gdCredits: {
      type: Number,
      default: 0,
    },
    piCredits: {
      type: Number,
      default: 0,
    },
    resumeReviewCredits: {
      type: Number,
      default: 0,
    },
    companyIntelAccess: {
      type: Boolean,
      default: false,
    },
    priorityBooking: {
      type: Boolean,
      default: false,
    },
    extendedQaAccess: {
      type: Boolean,
      default: false,
    },
    purchasedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
