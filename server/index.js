const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const cron = require('node-cron');

dotenv.config({ path: path.join(__dirname, '.env') });

const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const bookingRoutes = require('./routes/booking');
const reviewRoutes = require('./routes/reviews');
const favoriteRoutes = require('./routes/favorites');
const { runTomorrowEventReminders } = require('./utils/eventReminderJob');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/favorites', favoriteRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/eventora');
    console.log('MongoDB Connected');
    cron.schedule('0 * * * *', async () => {
      try {
        const result = await runTomorrowEventReminders();
        if (result.sent || result.failed) {
          console.log(`Event reminders sent: ${result.sent}; failed: ${result.failed}.`);
        }
      } catch (error) {
        console.error('Event reminder schedule failed:', error);
      }
    }, { timezone: process.env.REMINDER_TIMEZONE || 'Asia/Kolkata' });
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exitCode = 1;
  }
};

startServer();