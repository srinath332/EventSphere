const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { runTomorrowEventReminders } = require('../utils/eventReminderJob');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/eventora');
        const result = await runTomorrowEventReminders();
        console.log(`Event reminders sent: ${result.sent}; failed: ${result.failed}.`);
    } finally {
        await mongoose.disconnect();
    }
};

run().catch(error => {
    console.error('Event reminder job failed:', error);
    process.exitCode = 1;
});
