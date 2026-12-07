const BREVO_EMAIL_API_URL = 'https://api.brevo.com/v3/smtp/email';

const sendEmail = async (recipient, subject, htmlContent) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.EMAIL_USER;

    if (!apiKey || !senderEmail) {
        throw new Error('Brevo email configuration is incomplete.');
    }

    const response = await fetch(BREVO_EMAIL_API_URL, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'api-key': apiKey,
            'content-type': 'application/json'
        },
        body: JSON.stringify({
            sender: { name: 'EventSphere', email: senderEmail },
            to: [{ email: recipient }],
            subject,
            htmlContent
        }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        const responseBody = await response.json().catch(() => ({}));
        const details = typeof responseBody.message === 'string' ? `: ${responseBody.message}` : '';
        throw new Error(`Brevo email request failed with status ${response.status}${details}.`);
    }
};

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    await sendEmail(
        userEmail,
        `Booking Confirmed: ${eventTitle}`,
        `
        <h2>Hi ${userName}!</h2>
        <p>Your booking for the event <strong>${eventTitle}</strong> is successfully confirmed.</p>
        <p>Thank you for choosing EventSphere.</p>
      `
    );
    console.log('Booking confirmation email sent.');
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
    const message = messages[type];

    if (!title || !message) {
        throw new Error('Unsupported OTP email type.');
    }

    await sendEmail(
        userEmail,
        title,
        `
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                <h2 style="color: #111;">${title}</h2>
                <p style="color: #555; font-size: 16px;">${message}</p>
                <div style="margin: 20px auto; padding: 15px; font-size: 24px; font-weight: bold; background: #f4f4f4; width: max-content; letter-spacing: 5px;">
                    ${otp}
                </div>
                <p style="color: #999; font-size: 12px;">This code expires in 5 minutes. If you didn't request this, please ignore this email.</p>
            </div>
        `
    );
    console.log('OTP email sent.');
};

module.exports = { sendBookingEmail, sendOTPEmail };
