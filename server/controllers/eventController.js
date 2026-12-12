const Event = require('../models/Event');
const Booking = require('../models/Bookings');
const Review = require('../models/Review');

const isPastDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    return date.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10);
};

exports.getEvents = async (req, res) => {
    try {
        const filters = {};
        if (req.query.category) filters.category = req.query.category;
        if (req.query.search) filters.title = { $regex: req.query.search, $options: 'i' };
        if (req.query.status) filters.status = req.query.status;
        if (req.query.from || req.query.to) {
            filters.date = {};
            if (req.query.from) filters.date.$gte = new Date(req.query.from);
            if (req.query.to) filters.date.$lte = new Date(req.query.to);
        }
        if (!req.user || req.user.role !== 'admin') {
            // Legacy events without a status are shown as published in the admin UI.
            filters.status = { $in: ['published', null] };
        }

        const events = await Event.find(filters).populate('createdBy', 'name email');
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id).populate('createdBy', 'name email');
        if (!event) return res.status(404).json({ message: 'Event not found' });
        if (event.status === 'draft' && (!req.user || req.user.role !== 'admin')) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, startTime, endTime, location, category, totalSeats, ticketPrice, image, imageUrl, status } = req.body;
        if (isPastDate(date)) {
            return res.status(400).json({ message: 'Event date cannot be in the past' });
        }
        if (!startTime || !endTime) {
            return res.status(400).json({ message: 'Start time and end time are required' });
        }
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
            return res.status(400).json({ message: 'Invalid event time format' });
        }
        if (endTime <= startTime) {
            return res.status(400).json({ message: 'End time must be after start time' });
        }
        const event = await Event.create({
            title,
            description,
            date,
            startTime,
            endTime,
            location,
            category,
            totalSeats,
            availableSeats: totalSeats,
            ticketPrice: ticketPrice || 0,
            image: req.file
                ? (req.file.cloudinaryUrl || `/uploads/events/${req.file.filename}`)
                : (imageUrl || image || ''),
            status: ['draft', 'published', 'completed'].includes(status) ? status : 'published',
            createdBy: req.user.id
        });
        res.status(201).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.updateEvent = async (req, res) => {
    try {
        const updates = { ...req.body };
        if (updates.date && isPastDate(updates.date)) {
            return res.status(400).json({ message: 'Event date cannot be in the past' });
        }
        if (updates.startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates.startTime)) {
            return res.status(400).json({ message: 'Invalid start time format' });
        }
        if (updates.endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates.endTime)) {
            return res.status(400).json({ message: 'Invalid end time format' });
        }
        if (updates.startTime || updates.endTime) {
            const existing = await Event.findById(req.params.id).select('startTime endTime');
            if (!existing) return res.status(404).json({ message: 'Event not found' });
            const startTime = updates.startTime || existing.startTime;
            const endTime = updates.endTime || existing.endTime;
            if (startTime && endTime && endTime <= startTime) {
                return res.status(400).json({ message: 'End time must be after start time' });
            }
        }
        if (updates.status && !['draft', 'published', 'completed'].includes(updates.status)) {
            return res.status(400).json({ message: 'Invalid event status' });
        }
        const event = await Event.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const confirmedBookings = await Booking.exists({ eventId: req.params.id, status: 'confirmed' });
        if (confirmedBookings) {
            return res.status(400).json({ message: 'Cannot delete an event with confirmed bookings. Cancel or complete the event instead.' });
        }
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.getAnalytics = async (req, res) => {
    try {
        const [events, bookings, reviews] = await Promise.all([
            Event.find(),
            Booking.find().populate('eventId', 'title status category').populate('userId', 'name email'),
            Review.find()
        ]);

        const confirmed = bookings.filter(booking => booking.status === 'confirmed');
        const revenue = confirmed
            .filter(booking => booking.paymentStatus === 'paid')
            .reduce((sum, booking) => sum + (booking.amount || 0), 0);

        const eventRevenue = {};
        const eventBookings = {};
        const categoryBookings = {};
        for (const booking of confirmed) {
            const eventTitle = booking.eventId?.title || 'Deleted event';
            const categoryEvent = booking.eventId;
            eventRevenue[eventTitle] = (eventRevenue[eventTitle] || 0) +
                (booking.paymentStatus === 'paid' ? (booking.amount || 0) : 0);
            eventBookings[eventTitle] = (eventBookings[eventTitle] || 0) + 1;
            const category = categoryEvent?.category || 'Other';
            categoryBookings[category] = (categoryBookings[category] || 0) + 1;
        }

        res.json({
            totals: {
                events: events.length,
                bookings: bookings.length,
                confirmed: confirmed.length,
                pending: bookings.filter(booking => booking.status === 'pending').length,
                cancelled: bookings.filter(booking => booking.status === 'cancelled').length,
                revenue,
                reviews: reviews.length
            },
            eventRevenue: Object.entries(eventRevenue).map(([name, value]) => ({ name, value })),
            eventBookings: Object.entries(eventBookings).map(([name, value]) => ({ name, value })),
            categoryBookings: Object.entries(categoryBookings).map(([name, value]) => ({ name, value }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};