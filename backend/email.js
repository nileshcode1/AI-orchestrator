const sgMail = require("@sendgrid/mail");
require("dotenv").config();

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY || "";
const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || "no-reply@example.com";
const FROM_NAME = process.env.SENDGRID_FROM_NAME || "AGA";

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

async function sendMail({ to, subject, html, text }) {
  if (!SENDGRID_API_KEY) {
    throw new Error("Missing SENDGRID_API_KEY env var");
  }
  const msg = {
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    subject,
    text: text || html?.replace(/<[^>]+>/g, " ") || "",
    html: html || (text ? `<pre>${text}</pre>` : ""),
  };
  return sgMail.send(msg);
}

module.exports = { sendMail };
