const Booking = require('../models/Bookings');
const { sendEventReminderEmail } = require('./email');

const getDateKey = (date, timeZone) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
};

const getTomorrowDateKey = (now, timeZone) => {
    const [year, month, day] = getDateKey(now, timeZone).split('-').map(Number);
    const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));
    return `${tomorrow.getUTCFullYear()}-${String(tomorrow.getUTCMonth() + 1).padStart(2, '0')}-${String(tomorrow.getUTCDate()).padStart(2, '0')}`;
};

const runTomorrowEventReminders = async (
    now = new Date(),
    timeZone = process.env.REMINDER_TIMEZONE || 'Asia/Kolkata'
) => {
    const tomorrowDateKey = getTomorrowDateKey(now, timeZone);
    const staleClaimBefore = new Date(now.getTime() - 60 * 60 * 1000);
    const bookings = await Booking.find({ status: 'confirmed', reminderSentAt: null })
        .populate('userId', 'name email')
        .populate('eventId', 'title date startTime endTime location');
    let sent = 0;
    let failed = 0;

    for (const booking of bookings) {
        const event = booking.eventId;
        const eventDate = event ? new Date(event.date) : null;
        if (
            !booking.userId?.email ||
            !event ||
            !eventDate ||
            Number.isNaN(eventDate.getTime()) ||
            getDateKey(eventDate, timeZone) !== tomorrowDateKey
        ) {
            continue;
        }

        const claimedAt = now;
        const claimedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                status: 'confirmed',
                reminderSentAt: null,
                $or: [
                    { reminderClaimedAt: null },
                    { reminderClaimedAt: { $lt: staleClaimBefore } }
                ]
            },
            { $set: { reminderClaimedAt: claimedAt } },
            { new: true }
        );
        if (!claimedBooking) continue;

        try {
            await sendEventReminderEmail(booking.userId.email, booking.userId.name, event);
            const result = await Booking.updateOne(
                { _id: booking._id, reminderClaimedAt: claimedAt, reminderSentAt: null },
                { $set: { reminderSentAt: now }, $unset: { reminderClaimedAt: 1 } }
            );
            if (result.modifiedCount !== 1) {
                throw new Error('Could not record the sent event reminder.');
            }
            sent += 1;
        } catch (error) {
            failed += 1;
            try {
                await Booking.updateOne(
                    { _id: booking._id, reminderClaimedAt: claimedAt, reminderSentAt: null },
                    { $unset: { reminderClaimedAt: 1 } }
                );
            } catch (releaseError) {
                console.error('Unable to release event reminder claim:', releaseError);
            }
            console.error(`Unable to send event reminder for booking ${booking._id}:`, error);
        }
    }

    return { sent, failed };
};

module.exports = { runTomorrowEventReminders };
