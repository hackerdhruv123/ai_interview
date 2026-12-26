const nodemailer = require("nodemailer");

const port = Number(process.env.EMAIL_PORT || 465);
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port,
  secure: process.env.EMAIL_SECURE
    ? process.env.EMAIL_SECURE === "true"
    : port === 465,
  auth: {
    user: process.env.EMAIL_USER,
    // Gmail App Passwords may be copied with display spaces; SMTP expects none.
    pass: process.env.EMAIL_PASS?.replace(/\s+/g, ""),
  },
});

module.exports = transporter;
