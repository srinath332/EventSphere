const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');

exports.getFavorites = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('favoriteEvents');
        if (!user) return res.status(401).json({ message: 'Not authorized, user not found' });
        res.json(user.favoriteEvents.map(eventId => eventId.toString()));
    } catch (error) {
        res.status(500).json({ message: 'Unable to load favorites', error: error.message });
    }
};

exports.addFavorite = async (req, res) => {
    try {
        const { eventId } = req.params;
        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({ message: 'Invalid event ID' });
        }

        const event = await Event.findById(eventId).select('_id status');
        if (!event || (event.status && event.status !== 'published')) {
            return res.status(404).json({ message: 'Published event not found' });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $addToSet: { favoriteEvents: event._id } },
            { new: true }
        ).select('favoriteEvents');
        if (!user) return res.status(401).json({ message: 'Not authorized, user not found' });
        res.json(user.favoriteEvents.map(favoriteId => favoriteId.toString()));
    } catch (error) {
        res.status(500).json({ message: 'Unable to save favorite', error: error.message });
    }
};

exports.removeFavorite = async (req, res) => {
    try {
        const { eventId } = req.params;
        if (!mongoose.isValidObjectId(eventId)) {
            return res.status(400).json({ message: 'Invalid event ID' });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $pull: { favoriteEvents: eventId } },
            { new: true }
        ).select('favoriteEvents');
        if (!user) return res.status(401).json({ message: 'Not authorized, user not found' });
        res.json(user.favoriteEvents.map(favoriteId => favoriteId.toString()));
    } catch (error) {
        res.status(500).json({ message: 'Unable to remove favorite', error: error.message });
    }
};
