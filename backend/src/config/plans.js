const PLANS = {
  starter: {
    name: 'Kickstart',
    price: 249, // INR
    gdCredits: 3,
    piCredits: 0,
    resumeReviewCredits: 0,
    companyIntelAccess: false,
    priorityBooking: false,
    extendedQaAccess: false,
  },
  placement_crack: {
    name: 'Accelerator',
    price: 749,
    gdCredits: 2,
    piCredits: 1,
    resumeReviewCredits: 1,
    companyIntelAccess: true,
    priorityBooking: true,
    extendedQaAccess: false,
  },
  pro: {
    name: 'Elite 50',
    price: 1149,
    gdCredits: 3,
    piCredits: 2,
    resumeReviewCredits: 2,
    companyIntelAccess: true,
    priorityBooking: true,
    extendedQaAccess: true,
  },
  single_gd: {
    name: 'Single GD Session',
    price: 99,
    gdCredits: 1,
    piCredits: 0,
    resumeReviewCredits: 0,
    companyIntelAccess: false,
    priorityBooking: false,
    extendedQaAccess: false,
  }
};

module.exports = PLANS;
