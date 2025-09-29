import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: "mail.endbounce.io",
  port: 587,
  secure: false,
  requireTLS: true,
  auth: {
    user: "support@endbounce.io",
    pass: "EndBounce#$123",
  },
  tls: {
    rejectUnauthorized: true,
  },
  logger: true, // 👈 log SMTP exchange
  debug: true, // 👈 log everything
});

// Test email
const mailOptions = {
  from: "sales@endbounce.io", // must be a verified sender in SendGrid
  to: "health-test-yqtut4-1759102926401@health.inboxdoctor.ai", // put your email here
  subject: " Test Email",
  text: "Hello! This is a test email from Nodemailer .",
};

async function sendTestEmail() {
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent:", info.response);
  } catch (err) {
    console.error("❌ Error sending email:", err);
  }
}

sendTestEmail();
