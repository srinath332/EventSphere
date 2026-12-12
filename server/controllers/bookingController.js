const Booking = require('../models/Bookings.js');
const Event = require('../models/Event');
const OTP = require('../models/OTP');
const { sendBookingEmail, sendOTPEmail } = require('../utils/email');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOTP();
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        await OTP.findOneAndDelete({ email: req.user.email, action: 'event_booking' });
        await OTP.create({ email: req.user.email, otp, action: 'event_booking' });
        res.json({ message: 'OTP sent successfully' });
    } catch (error) {
        console.error('Failed to send event booking OTP:', error.message);
        const message = error.message.startsWith('Email configuration is incomplete')
            ? 'Email is not configured. Set EMAIL_USER and either EMAIL_PASS (a Gmail app password) or all Gmail OAuth credentials in server/.env.'
            : 'Unable to send the verification code. Check the server email settings and try again.';
        res.status(503).json({ message });
    }
};

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body;

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        if (event.status !== 'published') return res.status(400).json({ message: 'This event is not available for booking' });
        if (event.availableSeats <= 0) return res.status(400).json({ message: 'No seats available' });

        const validOTP = await OTP.findOne({ email: req.user.email, otp, action: 'event_booking' });
        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP for booking' });
        }

        const existingBooking = await Booking.findOne({ userId: req.user.id, eventId });
        if (existingBooking && existingBooking.status !== 'cancelled') {
            return res.status(400).json({ message: 'Already booked or pending' });
        }

        const booking = await Booking.create({
            userId: req.user.id,
            eventId,
            status: 'pending',
            paymentStatus: 'not_paid',
            amount: event.ticketPrice
        });

        await OTP.deleteOne({ _id: validOTP._id });
        res.status(201).json({ message: 'Booking request submitted', booking });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.confirmBooking = async (req, res) => {
    let reservedEventId;
    try {
        const { paymentStatus } = req.body; // 'paid' or 'not_paid'
        if (paymentStatus && !['paid', 'not_paid'].includes(paymentStatus)) {
            return res.status(400).json({ message: 'Invalid payment status' });
        }

        const booking = await Booking.findById(req.params.id).populate('userId').populate('eventId');
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        if (!booking.userId || !booking.eventId) {
            return res.status(404).json({ message: 'Booking user or event not found' });
        }
        if (booking.status !== 'pending') {
            return res.status(400).json({ message: 'Only pending bookings can be confirmed' });
        }

        const event = booking.eventId;
        if (event.status && event.status !== 'published') {
            return res.status(400).json({ message: 'This event is not available for confirmation' });
        }

        const updatedEvent = await Event.findOneAndUpdate(
            {
                _id: event._id,
                status: { $in: ['published', null] },
                availableSeats: { $gt: 0 }
            },
            { $inc: { availableSeats: -1 } },
            { new: true }
        );
        if (!updatedEvent) {
            return res.status(400).json({ message: 'No seats available or event is no longer published' });
        }
        reservedEventId = event._id;

        const update = { status: 'confirmed' };
        if (paymentStatus) update.paymentStatus = paymentStatus;
        const confirmedBooking = await Booking.findOneAndUpdate(
            { _id: req.params.id, status: 'pending' },
            { $set: update },
            { new: true, runValidators: true }
        ).populate('userId').populate('eventId');
        if (!confirmedBooking) {
            await Event.updateOne({ _id: reservedEventId }, { $inc: { availableSeats: 1 } });
            reservedEventId = null;
            return res.status(400).json({ message: 'Booking is no longer pending' });
        }
        reservedEventId = null;

        let emailWarning = '';
        try {
            await sendBookingEmail(confirmedBooking.userId.email, confirmedBooking.userId.name, confirmedBooking.eventId.title);
        } catch (emailError) {
            console.error('Booking confirmed, but confirmation email failed:', emailError);
            emailWarning = 'Booking confirmed, but the confirmation email could not be sent.';
        }

        res.json({ message: 'Booking confirmed successfully', booking: confirmedBooking, emailWarning });
    } catch (error) {
        if (reservedEventId) {
            try {
                const rollback = await Event.updateOne({ _id: reservedEventId }, { $inc: { availableSeats: 1 } });
                if (rollback.modifiedCount !== 1) {
                    console.error('Failed to restore event seat after booking confirmation error:', reservedEventId);
                }
            } catch (rollbackError) {
                console.error('Failed to restore event seat after booking confirmation error:', rollbackError);
            }
        }
        console.error('Failed to confirm booking:', error);
        res.status(500).json({ message: 'Unable to confirm booking', error: error.message });
    }
};

exports.getMyBookings = async (req, res) => {
    try {
        const bookings = req.user.role === 'admin'
            ? await Booking.find().populate('eventId').populate('userId', 'name email').sort({ createdAt: -1 })
            : await Booking.find({ userId: req.user.id }).populate('eventId').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        if (booking.status === 'cancelled') return res.status(400).json({ message: 'Already cancelled' });
        if (booking.paymentStatus === 'paid') {
            return res.status(400).json({ message: 'Paid bookings cannot be cancelled.' });
        }

        const wasConfirmed = booking.status === 'confirmed';

        booking.status = 'cancelled';
        await booking.save();

        // Only restore the seat if it was actually confirmed and deducted
        if (wasConfirmed) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};