import nodemailer from "nodemailer";

// const transporter = nodemailer.createTransport({
//   service: "gmail",
//   auth: {
//     user: "support@endbounce.com",
//     pass: "kfgplheyylskdofa",
//   },
// });

// const transporter = nodemailer.createTransport({
//   host: "smtp.sendgrid.net",
//   port: 587,
//   auth: {
//     user: "apikey", // fixed username for SendGrid
//     pass: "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", // replace with your key
//   },
// });

// const transporter = nodemailer.createTransport({
//   host: "smtp.zeptomail.in",
//   port: 587,
//   auth: {
//     user: "emailapikey", // fixed username for SendGrid
//     pass: "PHtE6r0JRb2+2GQooBYG5Ke9Q5L2Mdx7qLg2KQdPsN5FCKAHTk1d+t4pxDDm+B4iUvhLF//OyIpq4Lmb4OnTIjrlYztOCWqyqK3sx/VYSPOZsbq6x00asFoad0ffXY7mc9Js1CDRv9/eNA==", // replace with your key
//   },
// });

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

export default async function sendMail({ to, subject, html }) {
  const mailOptions = {
    from: '"EndBounce" <support@endbounce.io>',
    to,
    subject,
    html,
  };

  await transporter.sendMail(mailOptions);
}
