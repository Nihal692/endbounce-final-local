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

export const sendOtpEmail = async (
  toEmail,
  otp,
  type = "signup",
  firstName = "there"
) => {
  let subject, html;

  if (type === "signup") {
    subject = "🔑 Verify Your EndBounce Account";
    html = `
      <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Verify Your Account – EndBounce</title>
  </head>
  <body
    style="
      background-color: #f3f4f6;
      padding: 40px;
      font-family: 'Segoe UI', Arial, sans-serif;
    "
  >
    <div
      style="
        max-width: 600px;
        margin: auto;
        background-color: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        overflow: hidden;
      "
    >
      <!-- Logo Header -->
      <div
        style="
          background-color: #f9fafb;
          padding: 20px;
          text-align: center;
          border-bottom: 5px solid #e5e7eb;
        "
      >
        <img
          src="https://endbounce.com/logo.png"
          alt="EndBounce"
          style="display: block; margin: 0 auto; max-width: 180px; height: auto"
        />
      </div>

      <!-- Body -->
      <div style="padding: 40px 35px">
        <p
          style="
            font-size: 16px;
            color: #374151;
            margin: 0 0 20px;
            text-align: left;
          "
        >
          Hi ${firstName},
        </p>

        <p
          style="
            font-size: 15px;
            color: #374151;
            line-height: 1.6;
            margin: 0 0 25px;
            text-align: left;
          "
        >
          👋 Welcome to <strong style="color: #2563eb">EndBounce</strong>! We’re
          excited to have you on board. To secure your account, please use the
          One-Time Password (OTP) below:
        </p>

        <!-- OTP Box -->
        <div style="margin: 30px 0; text-align: center">
          <div
            style="
              display: inline-block;
              background-color: #eef2ff;
              border: 2px solid #c7d2fe;
              border-radius: 10px;
              padding: 25px 40px;
            "
          >
            <span
              style="
                display: inline-block;
                color: #1e3a8a;
                font-weight: bold;
                font-size: 30px;
                letter-spacing: 5px;
              "
            >
              ${otp}
            </span>
          </div>
        </div>

        <!-- Note -->
        <p
          style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.6;
            margin: 20px 0;
            text-align: center;
          "
        >
          ⏳ This code is valid for the next <strong>10 minutes</strong>. Please
          don’t share it with anyone.
        </p>

        <p
          style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.6;
            text-align: left;
            margin: 0;
          "
        >
          Didn’t sign up? You can safely ignore this email or
          <a
            href="mailto:support@endbounce.com"
            style="color: #2563eb; text-decoration: none"
          >
            contact our support team </a
          >.
        </p>
      </div>

      <!-- Footer -->
      <div
        style="
          background-color: #f9fafb;
          border-top: 1px solid #e5e7eb;
          padding: 20px;
          text-align: center;
        "
      >
        <p style="font-size: 13px; color: #9ca3af; margin: 0 0 8px">
          © ${new Date().getFullYear()} EndBounce Inc. All rights reserved.
        </p>
      </div>
    </div>
  </body>
</html>

    `;
  } else if (type === "2fa_setup") {
    subject = "🔒 Complete Your Two-Factor Authentication Setup";
    html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Two-Factor Authentication – EndBounce</title>
  </head>
  <body
    style="
      margin: 0;
      padding: 0;
      background-color: #f4f6f8;
      font-family: 'Segoe UI', Arial, sans-serif;
    "
  >
    <table
      width="100%"
      border="0"
      cellspacing="0"
      cellpadding="0"
      style="background: #f4f6f8; padding: 40px 0"
    >
      <tr>
        <td align="center">
          <table
            width="600"
            border="0"
            cellspacing="0"
            cellpadding="0"
            style="
              background: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
            "
          >
            <!-- Logo -->
            <tr>
              <td
                align="center"
                style="
                  background: #ffffff;
                  padding: 25px;
                  border-bottom: 1px solid #e5e7eb;
                "
              >
                <img
                  src="https://endbounce.com/logo.png"
                  alt="EndBounce"
                  style="max-width: 180px; height: auto"
                />
              </td>
            </tr>

            <!-- Main Body -->
            <tr>
              <td style="padding: 40px 35px">
                <h2
                  style="
                    color: #111827;
                    font-size: 22px;
                    font-weight: 600;
                    margin: 0 0 15px;
                    text-align: center;
                  "
                >
                  Secure Your Account with 2FA
                </h2>
                <br></br>

                <p
                  style="
                    font-size: 16px;
                    color: #374151;
                    line-height: 1.6;
                    margin: 0 0 25px;
                    text-align: left;
                  "
                >
                  Hi ${firstName},<br /><br />
                  To add an extra layer of security, please use the One-Time
                  Password (OTP) below to complete your
                  <strong style="color: #2563eb"
                    >Two-Factor Authentication (2FA)</strong
                  >
                  setup.
                </p>

                <!-- OTP Box -->
                <div style="margin: 30px 0; text-align: center">
                  <div
                    style="
                      display: inline-block;
                      background-color: #eef2ff;
                      border: 2px solid #4f46e5;
                      border-radius: 10px;
                      padding: 25px 40px;
                    "
                  >
                    <span
                      style="
                        color: #1e3a8a;
                        font-weight: 700;
                        font-size: 30px;
                        letter-spacing: 4px;
                      "
                    >
                      ${otp}
                    </span>
                  </div>
                </div>

                <!-- Security Note -->
                <p
                  style="
                    font-size: 14px;
                    color: #374151;
                    text-align: center;
                    margin: 0 0 25px;
                    line-height: 1.6;
                  "
                >
                  ⏳ <strong>This code will expire in 5 minutes.</strong><br />
                  For your protection, do not share it with anyone.
                </p>

                <!-- Benefits -->
                <div
                  style="
                    margin: 25px 0;
                    padding: 20px;
                    background: #f9fafb;
                    border: 1px solid #e5e7eb;
                    border-radius: 8px;
                    text-align: center;
                  "
                >
                  <p
                    style="
                      margin: 0;
                      font-size: 14px;
                      color: #4b5563;
                      line-height: 1.6;
                    "
                  >
                    Once enabled, 2FA ensures that even if your password is
                    stolen, your account remains safe. Every login will require
                    both your password <em>and</em> a verification code.
                  </p>
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td
                style="
                  background: #f9fafb;
                  padding: 20px;
                  text-align: center;
                  font-size: 12px;
                  color: #6b7280;
                "
              >
                <p style="margin: 0">
                  © ${new Date().getFullYear()} EndBounce Inc. All rights
                  reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
    `;
  } else if (type === "login") {
    subject = "🔑 Secure Login to Your EndBounce Account";
    html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Login Verification – EndBounce</title>
  </head>
  <body
    style="
      margin: 0;
      padding: 0;
      background-color: #f4f6f8;
      font-family: 'Segoe UI', Arial, sans-serif;
    "
  >
    <table
      width="100%"
      border="0"
      cellspacing="0"
      cellpadding="0"
      style="background: #f4f6f8; padding: 40px 0"
    >
      <tr>
        <td align="center">
          <table
            width="600"
            border="0"
            cellspacing="0"
            cellpadding="0"
            style="
              background: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
            "
          >
            <!-- Logo -->
            <tr>
              <td
                align="center"
                style="
                  background: #ffffff;
                  padding: 25px;
                  border-bottom: 1px solid #e5e7eb;
                "
              >
                <img
                  src="https://endbounce.com/logo.png"
                  alt="EndBounce"
                  style="max-width: 180px; height: auto"
                />
              </td>
            </tr>

            <!-- Main Body -->
            <tr>
              <td style="padding: 40px 35px">
                <h2
                  style="
                    color: #111827;
                    font-size: 22px;
                    font-weight: 600;
                    margin: 0 0 15px;
                    text-align: center;
                  "
                >
                  Login Verification Required
                </h2>
                <br />

                <p
                  style="
                    font-size: 16px;
                    color: #374151;
                    line-height: 1.6;
                    margin: 0 0 25px;
                    text-align: left;
                  "
                >
                  Hi ${firstName},,<br /><br />
                  We received a request to log in to your
                  <strong style="color: #4f46e5">EndBounce account</strong>.
                  Please use the One-Time Password (OTP) below to confirm your
                  login:
                </p>

                <!-- OTP Box -->
                <div style="margin: 30px 0; text-align: center">
                  <div
                    style="
                      display: inline-block;
                      background-color: #eef2ff;
                      border: 2px solid #4f46e5;
                      border-radius: 10px;
                      padding: 25px 40px;
                    "
                  >
                    <span
                      style="
                        color: #1e3a8a;
                        font-weight: 700;
                        font-size: 30px;
                        letter-spacing: 4px;
                      "
                    >
                      ${otp}
                    </span>
                  </div>
                </div>

                <!-- Quick Expiry -->
                <p
                  style="
                    font-size: 14px;
                    color: #374151;
                    text-align: center;
                    margin: 0 0 25px;
                    line-height: 1.6;
                  "
                >
                  ⏳ <strong>This code will expire in 5 minutes.</strong><br />
                  For your protection, do not share it with anyone.
                </p>

                <!-- Security Alert -->
                <div
                  style="
                    margin: 25px 0;
                    padding: 20px;
                    background: #fef2f2;
                    border: 1px solid #fecaca;
                    border-radius: 8px;
                    text-align: center;
                  "
                >
                  <p
                    style="
                      margin: 0;
                      font-size: 14px;
                      color: #7f1d1d;
                      line-height: 1.6;
                    "
                  >
                    🚨 <strong>Didn’t request this login?</strong><br />
                    Please
                    <a
                      href="mailto:support@endbounce.com"
                      style="color: #dc2626; text-decoration: none"
                      >contact our security team</a
                    >
                    immediately and change your password.
                  </p>
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td
                style="
                  background: #f9fafb;
                  padding: 20px;
                  text-align: center;
                  font-size: 12px;
                  color: #6b7280;
                "
              >
                <p style="margin: 0">
                  © ${new Date().getFullYear()} EndBounce Inc. All rights
                  reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
    `;
  }

  const mailOptions = {
    from: "support@endbounce.io",
    to: toEmail,
    subject,
    html,
  };

  await transporter.sendMail(mailOptions);
};

export default transporter;
