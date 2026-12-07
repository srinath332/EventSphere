const express = require('express');
const router = express.Router();
const { getEvents, getEventById, createEvent, updateEvent, deleteEvent, getAnalytics } = require('../controllers/eventController');
const { protect, admin, optionalProtect } = require('../middleware/auth');
const uploadEventImage = require('../middleware/uploadEventImage');

router.get('/', optionalProtect, getEvents);
router.get('/analytics/summary', protect, admin, getAnalytics);
router.get('/:id', optionalProtect, getEventById);
router.post('/', protect, admin, uploadEventImage, createEvent);
router.put('/:id', protect, admin, updateEvent);
router.delete('/:id', protect, admin, deleteEvent);

module.exports = router;