const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getEventReviews, createOrUpdateReview } = require('../controllers/reviewController');

router.get('/:eventId', getEventReviews);
router.put('/:eventId', protect, createOrUpdateReview);

module.exports = router;
