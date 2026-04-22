const Booking = require('../models/Booking');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { sendBookingReminderEmail, isEmailConfigured } = require('./emailService');
const { sendBookingReminderWA } = require('../controllers/whatsappController');
const { createNotification } = require('../controllers/notificationController');

// ─── Smart Reminder Service ──────────────────────────────────────────────────
class ReminderService {
  
  // ─── Send 24-hour reminder ─────────────────────────────────────────────────
  static async send24HourReminder() {
    try {
      console.log('🔔 Running 24-hour reminder job...');
      
      // Find bookings that are 24 hours away and haven't received 24h reminder
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      
      const bookings = await Booking.find({
        date: tomorrowStr,
        status: 'upcoming',
        'remindersSent.twentyFourHour': { $ne: true }
      })
      .populate('userId', 'displayName email phone reminderPreferences')
      .populate('doctorId', 'name category');

      console.log(`📋 Found ${bookings.length} bookings for 24h reminders`);

      for (const booking of bookings) {
        try {
          await this.sendReminder(booking, '24hour');
          
          // Mark 24h reminder as sent
          await Booking.findByIdAndUpdate(booking._id, {
            'remindersSent.twentyFourHour': true
          });
          
          console.log(`✅ 24h reminder sent for booking ${booking._id}`);
        } catch (err) {
          console.error(`❌ Failed to send 24h reminder for booking ${booking._id}:`, err.message);
        }
      }
      
      console.log('🔔 24-hour reminder job completed');
    } catch (err) {
      console.error('❌ 24-hour reminder job failed:', err.message);
    }
  }

  // ─── Send 1-hour reminder ──────────────────────────────────────────────────
  static async send1HourReminder() {
    try {
      console.log('🔔 Running 1-hour reminder job...');
      
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      
      // Find bookings starting in the next hour
      const todayStr = now.toISOString().split('T')[0];
      const currentHour = now.getHours();
      const nextHour = oneHourLater.getHours();
      
      const timeSlots = [];
      for (let h = currentHour; h <= nextHour; h++) {
        timeSlots.push(`${String(h).padStart(2, '0')}:00`);
        timeSlots.push(`${String(h).padStart(2, '0')}:30`);
      }
      
      const bookings = await Booking.find({
        date: todayStr,
        time: { $in: timeSlots },
        status: 'upcoming',
        'remindersSent.oneHour': { $ne: true }
      })
      .populate('userId', 'displayName email phone reminderPreferences')
      .populate('doctorId', 'name category');

      console.log(`📋 Found ${bookings.length} bookings for 1h reminders`);

      for (const booking of bookings) {
        try {
          // Check if session is actually within 1 hour
          const sessionDateTime = new Date(`${booking.date}T${booking.time}:00`);
          const timeDiff = sessionDateTime.getTime() - now.getTime();
          const hoursUntil = timeDiff / (1000 * 60 * 60);
          
          if (hoursUntil <= 1 && hoursUntil > 0) {
            await this.sendReminder(booking, '1hour');
            
            // Mark 1h reminder as sent
            await Booking.findByIdAndUpdate(booking._id, {
              'remindersSent.oneHour': true
            });
            
            console.log(`✅ 1h reminder sent for booking ${booking._id}`);
          }
        } catch (err) {
          console.error(`❌ Failed to send 1h reminder for booking ${booking._id}:`, err.message);
        }
      }
      
      console.log('🔔 1-hour reminder job completed');
    } catch (err) {
      console.error('❌ 1-hour reminder job failed:', err.message);
    }
  }

  // ─── Send 15-minute reminder ───────────────────────────────────────────────
  static async send15MinuteReminder() {
    try {
      console.log('🔔 Running 15-minute reminder job...');
      
      const now = new Date();
      const fifteenMinutesLater = new Date(now.getTime() + 15 * 60 * 1000);
      
      // Find bookings starting in the next 15 minutes
      const todayStr = now.toISOString().split('T')[0];
      
      const bookings = await Booking.find({
        date: todayStr,
        status: 'upcoming',
        'remindersSent.fifteenMinute': { $ne: true }
      })
      .populate('userId', 'displayName email phone reminderPreferences')
      .populate('doctorId', 'name category');

      console.log(`📋 Found ${bookings.length} potential bookings for 15min reminders`);

      for (const booking of bookings) {
        try {
          // Check if session is actually within 15 minutes
          const sessionDateTime = new Date(`${booking.date}T${booking.time}:00`);
          const timeDiff = sessionDateTime.getTime() - now.getTime();
          const minutesUntil = timeDiff / (1000 * 60);
          
          if (minutesUntil <= 15 && minutesUntil > 0) {
            await this.sendReminder(booking, '15minute');
            
            // Mark 15min reminder as sent
            await Booking.findByIdAndUpdate(booking._id, {
              'remindersSent.fifteenMinute': true
            });
            
            console.log(`✅ 15min reminder sent for booking ${booking._id}`);
          }
        } catch (err) {
          console.error(`❌ Failed to send 15min reminder for booking ${booking._id}:`, err.message);
        }
      }
      
      console.log('🔔 15-minute reminder job completed');
    } catch (err) {
      console.error('❌ 15-minute reminder job failed:', err.message);
    }
  }

  // ─── Send reminder via multiple channels ───────────────────────────────────
  static async sendReminder(booking, type) {
    const user = booking.userId;
    const doctor = booking.doctorId;
    
    if (!user || !doctor) {
      throw new Error('Missing user or doctor data');
    }

    const reminderData = {
      patientName: user.displayName,
      doctorName: doctor.name,
      date: booking.date,
      time: booking.time,
      duration: booking.duration,
      mode: booking.mode,
      sessionLink: booking.sessionLink,
      type: type
    };

    const preferences = user.reminderPreferences || {};
    const results = { email: false, whatsapp: false, push: false };

    // ─── Email Reminder ────────────────────────────────────────────────────
    if (preferences.email !== false && user.email && isEmailConfigured()) {
      try {
        await sendBookingReminderEmail(user.email, reminderData);
        results.email = true;
      } catch (err) {
        console.error(`Email reminder failed for ${booking._id}:`, err.message);
      }
    }

    // ─── WhatsApp Reminder ─────────────────────────────────────────────────
    if (preferences.whatsapp !== false && user.phone) {
      try {
        await sendBookingReminderWA(user.phone, reminderData);
        results.whatsapp = true;
      } catch (err) {
        console.error(`WhatsApp reminder failed for ${booking._id}:`, err.message);
      }
    }

    // ─── Push Notification ─────────────────────────────────────────────────
    if (preferences.push !== false) {
      try {
        const message = this.getReminderMessage(type, doctor.name, booking.time);
        await createNotification(
          user._id,
          'session_reminder',
          'Session Reminder',
          message,
          `/bookings/${booking._id}`,
          { bookingId: booking._id, type }
        );
        results.push = true;
      } catch (err) {
        console.error(`Push notification failed for ${booking._id}:`, err.message);
      }
    }

    return results;
  }

  // ─── Get reminder message based on type ────────────────────────────────────
  static getReminderMessage(type, doctorName, time) {
    switch (type) {
      case '24hour':
        return `Your therapy session with Dr. ${doctorName} is tomorrow at ${time}. Don't forget to prepare!`;
      case '1hour':
        return `Your therapy session with Dr. ${doctorName} starts in 1 hour at ${time}. Get ready!`;
      case '15minute':
        return `Your therapy session with Dr. ${doctorName} starts in 15 minutes! Join now.`;
      default:
        return `Reminder: Your therapy session with Dr. ${doctorName} is coming up.`;
    }
  }

  // ─── Update user reminder preferences ──────────────────────────────────────
  static async updateReminderPreferences(userId, preferences) {
    try {
      const validPreferences = {};
      
      // Validate preferences
      if (typeof preferences.email === 'boolean') {
        validPreferences.email = preferences.email;
      }
      if (typeof preferences.whatsapp === 'boolean') {
        validPreferences.whatsapp = preferences.whatsapp;
      }
      if (typeof preferences.push === 'boolean') {
        validPreferences.push = preferences.push;
      }

      await User.findByIdAndUpdate(userId, {
        reminderPreferences: validPreferences
      });

      return validPreferences;
    } catch (err) {
      throw new Error(`Failed to update reminder preferences: ${err.message}`);
    }
  }

  // ─── Get user reminder preferences ─────────────────────────────────────────
  static async getReminderPreferences(userId) {
    try {
      const user = await User.findById(userId).select('reminderPreferences');
      return user?.reminderPreferences || {
        email: true,
        whatsapp: true,
        push: true
      };
    } catch (err) {
      throw new Error(`Failed to get reminder preferences: ${err.message}`);
    }
  }

  // ─── Test reminder system ──────────────────────────────────────────────────
  static async testReminder(bookingId, type = '24hour') {
    try {
      const booking = await Booking.findById(bookingId)
        .populate('userId', 'displayName email phone reminderPreferences')
        .populate('doctorId', 'name category');

      if (!booking) {
        throw new Error('Booking not found');
      }

      const result = await this.sendReminder(booking, type);
      return {
        success: true,
        message: 'Test reminder sent successfully',
        channels: result
      };
    } catch (err) {
      return {
        success: false,
        message: err.message
      };
    }
  }
}

module.exports = ReminderService;