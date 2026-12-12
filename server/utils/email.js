const nodemailer = require('nodemailer');

const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_SEND_API_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

const getRequiredEmailConfig = () => {
    const senderEmail = process.env.EMAIL_USER;
    const clientId = process.env.GMAIL_CLIENT_ID;
    const clientSecret = process.env.GMAIL_CLIENT_SECRET;
    const refreshToken = process.env.GMAIL_REFRESH_TOKEN;

    if (!senderEmail) {
        throw new Error('Email configuration is incomplete. Set EMAIL_USER.');
    }

    if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(senderEmail)) {
        throw new Error('EMAIL_USER must be a valid Gmail address.');
    }

    const emailPass = process.env.EMAIL_PASS;
    if (emailPass) {
        return { senderEmail, emailPass };
    }

    if (!clientId || !clientSecret || !refreshToken) {
        throw new Error('Email configuration is incomplete. Set EMAIL_PASS or all Gmail OAuth credentials.');
    }

    return { senderEmail, clientId, clientSecret, refreshToken };
};

const getAccessToken = async ({ clientId, clientSecret, refreshToken }) => {
    const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
        method: 'POST',
        headers: {
            'content-type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token'
        }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Google OAuth token request failed with status ${response.status}${details ? `: ${details}` : ''}.`);
    }

    const tokenResponse = await response.json();
    if (typeof tokenResponse.access_token !== 'string' || !tokenResponse.access_token) {
        throw new Error('Google OAuth response did not contain an access token.');
    }

    return tokenResponse.access_token;
};

const encodeBase64Lines = (value) => {
    const base64 = Buffer.from(value, 'utf8').toString('base64');
    return base64.match(/.{1,76}/g)?.join('\r\n') ?? '';
};

const sendEmail = async (recipient, subject, htmlContent) => {
    const emailConfig = getRequiredEmailConfig();
    if (typeof recipient !== 'string' || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(recipient)) {
        throw new Error('Recipient must be a valid email address.');
    }

    if (emailConfig.emailPass) {
        const transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: {
                user: emailConfig.senderEmail,
                pass: emailConfig.emailPass
            }
        });
        await transporter.sendMail({
            from: `EventSphere <${emailConfig.senderEmail}>`,
            to: recipient,
            subject,
            html: htmlContent
        });
        return;
    }

    const accessToken = await getAccessToken(emailConfig);
    const mimeMessage = [
        `From: EventSphere <${emailConfig.senderEmail}>`,
        `To: <${recipient}>`,
        `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        encodeBase64Lines(htmlContent),
        ''
    ].join('\r\n');

    const response = await fetch(GMAIL_SEND_API_URL, {
        method: 'POST',
        headers: {
            authorization: `Bearer ${accessToken}`,
            'content-type': 'application/json'
        },
        body: JSON.stringify({
            raw: Buffer.from(mimeMessage, 'utf8').toString('base64url')
        }),
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Gmail API email request failed with status ${response.status}${details ? `: ${details}` : ''}.`);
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

const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[character]));

const sendEventReminderEmail = async (userEmail, userName, event) => {
    const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
        timeZone: process.env.REMINDER_TIMEZONE || 'Asia/Kolkata',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    const eventTime = event.startTime && event.endTime
        ? `<p><strong>Time:</strong> ${escapeHtml(event.startTime)} – ${escapeHtml(event.endTime)}</p>`
        : '';
    const eventLocation = event.location
        ? `<p><strong>Location:</strong> ${escapeHtml(event.location)}</p>`
        : '';

    await sendEmail(
        userEmail,
        `Reminder: ${event.title} is tomorrow`,
        `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Hi ${escapeHtml(userName)},</h2>
                <p>This is a reminder that your event is tomorrow.</p>
                <p><strong>${escapeHtml(event.title)}</strong></p>
                <p><strong>Date:</strong> ${escapeHtml(eventDate)}</p>
                ${eventTime}
                ${eventLocation}
                <p>We look forward to seeing you there!</p>
            </div>
        `
    );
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

module.exports = { sendBookingEmail, sendOTPEmail, sendEventReminderEmail };
