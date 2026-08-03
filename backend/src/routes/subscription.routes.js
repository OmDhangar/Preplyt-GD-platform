const router = require('express').Router();
const ctrl = require('../controllers/subscription.controller');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/me', ctrl.getSubsMe);

module.exports = router;
