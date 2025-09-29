import db from "../config/db.js";
import { publishOtpEmail } from "../queue/otpPublisher.js";
import bcrypt from "bcrypt";

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (users.length === 0) {
      // Extract domain
      const emailDomain = email.split("@")[1]?.toLowerCase();

      // List of free/public email domains
      const personalDomains = [
        "gmail.com",
        "yahoo.com",
        "outlook.com",
        "hotmail.com",
        "live.com",
        "aol.com",
        "icloud.com",
        "protonmail.com",
      ];

      if (personalDomains.includes(emailDomain)) {
        return res.status(400).json({
          success: false,
          message: "Please use official mail",
        });
      } else {
        return res.status(404).json({
          success: false,
          message: "This email is not registered",
        });
      }
    }

    const user = users[0];

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await db.query("UPDATE users SET otp_code = ? WHERE email = ?", [
      otp,
      email,
    ]);

    await publishOtpEmail({
      to: email,
      subject: "Your OTP to reset password",
      html: `
  <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Password Reset – EndBounce</title>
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
      <!-- Header -->
      <div
        style="
          background-color: #f9fafb;
          padding: 15px;
          text-align: center;
          border-bottom: 5px solid #e5e7eb;
        "
      >
        <img
          src="https://endbounce.com/logo.png"
          alt="EndBounce"
          style="display: block; margin: 0 auto; max-width: 200px; height: auto"
        />
      </div>

      <!-- Body -->
      <div style="padding: 40px 35px">
        <h2
          style="
            color: #1e3a8a;
            margin: 0 0 15px;
            font-size: 22px;
            text-align: center;
          "
        >
          Password Reset Request
        </h2>
        <br />

        <p
          style="
            font-size: 15px;
            color: #374151;
            line-height: 1.6;
            margin: 0 0 10px;
            text-align: left;
          "
        >
          Hello ${user.first_name},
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
          We received a request to reset your password. Use the OTP below to
          verify your identity and create a new password.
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
            <p
              style="
                font-size: 13px;
                color: #6366f1;
                margin: 0 0 12px;
                text-transform: uppercase;
                font-weight: 600;
                letter-spacing: 1px;
              "
            >
              Reset Code
            </p>
            <span
              style="
                display: inline-block;
                color: #1e3a8a;
                font-weight: bold;
                font-size: 30px;
                letter-spacing: 3px;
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
            text-align: center;
            margin: 0 0 20px;
          "
        >
          <strong>Note:</strong> This code is valid for 10 minutes. If you did
          not request a password reset, you can safely ignore this email.
        </p>

        <p
          style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.6;
            margin: 0;
            text-align: left;
          "
        >
          Thanks, <br />
          The EndBounce Team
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
        <p style="font-size: 13px; color: #9ca3af; margin: 0">
          © ${new Date().getFullYear()} EndBounce. All rights reserved.
        </p>
      </div>
    </div>
  </body>
</html>
  `,
    });

    res.json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Forgot password error:", err); // 👈 log full error
    res.status(500).json({
      message: "Internal server error",
      error: err.message, // 👈 optional: also return to frontend while debugging
    });
  }
};

export const verifyForgotPasswordOtp = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ? AND otp_code = ?",
      [email, otp]
    );
    if (users.length === 0)
      return res.status(400).json({ message: "Invalid OTP" });

    res.json({ message: "OTP verified. Proceed to reset password." });
  } catch (err) {
    res.status(500).json({ message: "Internal error" });
  }
};

export const resetPassword = async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await db.query(
      "UPDATE users SET password = ?, otp_code = NULL, otp_expires_at = NULL WHERE email = ?",
      [hashedPassword, email]
    );

    res.json({ message: "Password reset successfully" });
  } catch (err) {
    console.error("Error resetting password:", err);
    res.status(500).json({ message: "Error resetting password" });
  }
};

export const resendForgotPasswordOtp = async (req, res) => {
  const { email } = req.body;

  try {
    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (users.length === 0) {
      return res.status(404).json({ message: "This email is not registered" });
    }

    // Generate new OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await db.query("UPDATE users SET otp_code = ? WHERE email = ?", [
      otp,
      email,
    ]);

    await publishOtpEmail({
      to: email,
      subject: "Password Reset Request – One-Time Password",
      html: `
      <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Password Reset Request – EndBounce</title>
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
        <!-- Header -->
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
            style="display: block; margin: 0 auto; max-width: 160px; height: auto;"
          />
        </div>
        
        <!-- Body -->
        <div style="padding: 40px 35px;">
          <h2
            style="
              color: #1e3a8a;
              margin: 0 0 15px;
              font-size: 22px;
              text-align: center;
            "
          >
            Password Reset Request
          </h2>
          
          <p
            style="
              font-size: 15px;
              color: #374151;
              line-height: 1.6;
              margin: 0 10px 15px;
              text-align: left;
            "
          >
            Hello ${user?.first_name || ""},
          </p>

          <p
            style="
              font-size: 15px;
              color: #374151;
              line-height: 1.6;
              margin: 0 0 25px;
              text-align: center;
            "
          >
            You requested to reset your password. Use the OTP code below to
            verify your identity and create a new password.
          </p>
          
          <!-- OTP Box -->
          <div style="margin: 30px 0; text-align: center;">
            <div
              style="
                display: inline-block;
                background-color: #eef2ff;
                border: 2px solid #c7d2fe;
                border-radius: 10px;
                padding: 25px 40px;
              "
            >
              <p
                style="
                  font-size: 13px;
                  color: #6366f1;
                  margin: 0 0 12px;
                  text-transform: uppercase;
                  font-weight: 600;
                  letter-spacing: 1px;
                "
              >
                One-Time Password
              </p>
              <span
                style="
                  display: inline-block;
                  color: #1e3a8a;
                  font-weight: bold;
                  font-size: 30px;
                  letter-spacing: 3px;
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
              text-align: center;
              margin: 0 0 20px;
            "
          >
            <strong>Note:</strong> This OTP is valid for 10 minutes. Do not
            share this code with anyone.
          </p>
          
          <p
            style="
              font-size: 14px;
              color: #6b7280;
              line-height: 1.6;
              margin: 0;
              text-align: center;
            "
          >
            If you did not request this password reset, please ignore this email
            or
            <a
              href="mailto:support@endbounce.io"
              style="color: #4f46e5; text-decoration: none;"
              >contact support</a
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
          <p style="font-size: 13px; color: #9ca3af; margin: 0;">
            © ${new Date().getFullYear()} EndBounce. All rights reserved.
          </p>
        </div>
      </div>
    </body>
  </html>
  `,
    });

    res.json({ message: "New OTP sent to your email" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
};
