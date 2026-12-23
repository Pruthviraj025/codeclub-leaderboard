const dns = require('dns');
const nodemailer = require('nodemailer');

const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : null;
const smtpUser = process.env.SMTP_USER;
const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

console.log('Mailer config (nodemailer):', {
  host: smtpHost,
  port: smtpPort || 'auto (465/587)',
  smtp: smtpUser && smtpPass ? 'configured' : 'off',
  smtpUser: smtpUser || 'none',
});

const SUBJECT = 'Password Reset OTP - CodeClub Leaderboard';
const textBody = otp =>
  `Your OTP is ${otp}. It expires in 10 minutes. If you didn't request this, ignore this email.`;
const htmlBody = otp =>
  `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #1e293b; border-radius: 8px; background: #0f172a; color: #f8fafc;">
    <h2 style="color: #38bdf8; margin-top: 0;">CodeClub Leaderboard</h2>
    <p style="font-size: 15px; color: #cbd5e1;">Your password reset verification code is:</p>
    <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #22c55e; margin: 20px 0; padding: 12px; background: #1e293b; text-align: center; border-radius: 6px;">
      ${otp}
    </div>
    <p style="font-size: 13px; color: #94a3b8;">This code expires in <b>10 minutes</b>. If you did not request a password reset, please ignore this email.</p>
  </div>`;

function createTransport(port, secure) {
  return nodemailer.createTransport({
    host: smtpHost,
    port,
    secure,
    requireTLS: !secure,
    family: 4,
    lookup: (hostname, options, callback) => {
      const opts = typeof options === 'object' && options !== null ? { ...options, family: 4 } : { family: 4 };
      dns.lookup(hostname, opts, callback);
    },
    connectionTimeout: 10000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    tls: {
      servername: smtpHost,
      rejectUnauthorized: false,
    },
  });
}

async function sendOtpEmail(toEmail, otp) {
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured');
  }

  const attempts = smtpPort
    ? [{ port: smtpPort, secure: smtpPort === 465 }]
    : [
        { port: 465, secure: true },
        { port: 587, secure: false },
      ];

  let lastErr = null;
  for (const { port, secure } of attempts) {
    try {
      const transport = createTransport(port, secure);
      const info = await transport.sendMail({
        from: `CodeClub <${smtpUser}>`,
        to: toEmail,
        subject: SUBJECT,
        text: textBody(otp),
        html: htmlBody(otp),
      });
      console.log(`OTP email sent via nodemailer (${smtpHost}:${port}) to`, toEmail, 'id:', info.messageId);
      return { provider: 'nodemailer', id: info.messageId };
    } catch (err) {
      console.warn(`Nodemailer ${smtpHost}:${port} failed:`, err.message);
      lastErr = err;
    }
  }

  throw new Error(`Email delivery failed (SMTP: ${lastErr?.message || 'Unknown error'})`);
}

module.exports = { sendOtpEmail };
