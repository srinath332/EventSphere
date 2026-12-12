const Review = require('../models/Review');
const Booking = require('../models/Bookings');
const Event = require('../models/Event');

exports.getEventReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ eventId: req.params.eventId })
            .populate('userId', 'name')
            .sort({ createdAt: -1 });
        const result = reviews.map(review => ({
            _id: review._id,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt,
            user: review.userId
        }));
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.createOrUpdateReview = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { rating, comment } = req.body;
        if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        if (event.status !== 'completed') {
            return res.status(400).json({ message: 'Reviews are available after the event is completed' });
        }
        const booking = await Booking.findOne({
            userId: req.user.id,
            eventId,
            status: 'confirmed'
        });
        if (!booking) {
            return res.status(403).json({ message: 'Only confirmed attendees can review this event' });
        }
        const review = await Review.findOneAndUpdate(
            { userId: req.user.id, eventId },
            { rating: Number(rating), comment: comment || '' },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        res.json(review);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
