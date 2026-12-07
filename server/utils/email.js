const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
});

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject: `Booking Confirmed: ${eventTitle}`,
        html: `
        <h2>Hi ${userName}!</h2>
        <p>Your booking for the event <strong>${eventTitle}</strong> is successfully confirmed.</p>
        <p>Thank you for choosing EventSphere.</p>
      `
    };
    await transporter.sendMail(mailOptions);
    console.log('Email sent successfully to', userEmail);
};

const sendOTPEmail = async (userEmail, otp, type) => {
    const titles = {
        account_verification: 'Verify your EventSphere Account',
        event_booking: 'EventSphere Booking Verification',
        password_reset: 'Reset your EventSphere Password'
    };
    const messages = {
        account_verification: 'Please use the following OTP to verify your new EventSphere account.',
        event_booking: 'Please use the following OTP to verify and confirm your event booking.',
        password_reset: 'Please use the following OTP to reset your EventSphere password.'
    };
    const title = titles[type];
    const msg = messages[type];

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject: title,
        html: `
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                    <h2 style="color: #111;">${title}</h2>
                    <p style="color: #555; font-size: 16px;">${msg}</p>
                    <div style="margin: 20px auto; padding: 15px; font-size: 24px; font-weight: bold; background: #f4f4f4; width: max-content; letter-spacing: 5px;">
                        ${otp}
                    </div>
                    <p style="color: #999; font-size: 12px;">This code expires in 5 minutes. If you didn't request this, please ignore this email.</p>
                </div>
            `
    };
    await transporter.sendMail(mailOptions);
    console.log('OTP email sent.');
};

module.exports = { sendBookingEmail, sendOTPEmail };