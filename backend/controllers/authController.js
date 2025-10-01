import db from "../config/db.js";
import bcrypt from "bcrypt";
import { getCreditsByUserId } from "../models/userModel.js";
import geoip from "geoip-lite";
import sendMail from "../utils/sendMail.js";
import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const login = async (req, res) => {
  console.log("📩 Received login. Session:", req.sessionID);
  const { email, password } = req.body;

  try {
    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    const user = rows[0];
    if (!user) {
      // extract domain part
      const emailDomain = email.split("@")[1]?.toLowerCase();

      // common free email providers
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
        return res.status(401).json({
          success: false,
          message:
            "Please use company email - personal email addresses are not allowed",
        });
      } else {
        return res.status(401).json({
          success: false,
          message: "This email is not registered",
        });
      }
    }

    if (user.is_active === 0) {
      return res.status(403).json({
        success: false,
        message:
          "Your account has been deactivated by the admin. Please contact your admin to reactivate.",
      });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // 🔒 Enforce email verification
    if (
      !user.is_verified ||
      user.is_verified === 0 ||
      user.is_verified === "0"
    ) {
      // generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000);

      // store in DB
      await db.query(
        "UPDATE users SET otp_code = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE id = ?",
        [otp, user.id]
      );

      // ✅ Save to session so /verify-otp can find this user
      req.session.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
      };

      // send email
      await sendMail({
        to: user.email,
        subject: "Verify your email - EndBounce",
        html: `
  <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Email Verification – EndBounce</title>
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
          Email Verification Required
        </h2>
        <br />

        <p
          style="
            font-size: 15px;
            color: #374151;
            line-height: 1.6;
            margin: 0 15px 10px;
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
            text-align: center;
          "
        >
          Please use the following code to verify your email address and
          activate your account.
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
              Verification Code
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
          <strong>Note:</strong> This code will expire in 10 minutes. Do not
          share it with anyone.
        </p>

        <p
          style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.6;
            margin: 0 10px;
            text-align: center;
          "
        >
          If you did not request this verification, please ignore this email or
          <a
            href="mailto:support@endbounce.io"
            style="color: #4f46e5; text-decoration: none"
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
        <p style="font-size: 13px; color: #9ca3af; margin: 0">
          © ${new Date().getFullYear()} EndBounce. All rights reserved.
        </p>
      </div>
    </div>
  </body>
</html>
  `,
      });

      return res.status(403).json({
        success: false,
        message:
          "Please verify your email before logging in. We sent you a new code.",
        requiresVerification: true,
        email: user.email,
        redirectTo: "/verify-email",
      });
    }

    // 👉 Handle 2FA flow
    if (user.two_fa_method === "totp" || user.two_fa_method === "email") {
      req.session.pendingUser = {
        id: user.id,
        email: user.email,
        role: user.role,
      };
      return res.json({
        requires2FA: true,
        userId: user.id,
        email: user.email,
        method: user.two_fa_method,
      });
    }

    // ✅ 2FA not enabled — proceed with full login
    const creditsData = await getCreditsByUserId(user.id);
    const credits =
      (creditsData?.total_credits || 0) - (creditsData?.used_credits || 0);

    const userData = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      total_credits: creditsData?.total_credits || 0,
      used_credits: creditsData?.used_credits || 0,
    };

    await db.query(
      "INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())",
      [user.id, `${user.role} (${user.email}) logged in`]
    );

    // ✅ Set session user so requireAuth works
    req.session.user = userData;

    // 🌐 Extract IP and User Agent
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "";
    const userAgent = req.headers["user-agent"] || "";
    const geo = geoip.lookup(ip);
    const location = geo
      ? `${geo.city || "Unknown"}, ${geo.region || ""}, ${geo.country || ""}`
      : "Unknown";

    // 🧠 Check if this IP/device is new
    const [existing] = await db.query(
      "SELECT id FROM login_activity WHERE user_id = ? AND ip_address = ? AND user_agent = ?",
      [user.id, ip, userAgent]
    );

    if (existing.length === 0) {
      // 📝 Save new login activity
      await db.query(
        "INSERT INTO login_activity (user_id, ip_address, user_agent, location) VALUES (?, ?, ?, ?)",
        [user.id, ip, userAgent, location]
      );

      // 📧 Send login alert to user
      const loginTime = new Date().toLocaleString();
      await sendMail({
        to: user.email,
        subject: "🔐 New Login Detected - EndBounce",
        html: `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>New Login Alert – EndBounce</title>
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
            New Login Detected
          </h2>
          <br />

          <p
            style="
              font-size: 15px;
              color: #374151;
              line-height: 1.6;
              margin: 0 10px 20px;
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
              text-align: center;
            "
          >
            We detected a new login to your EndBounce account from a device we
            don’t recognize. Here are the details:
          </p>

          <!-- Login Details Box -->
          <div
            style="
              background-color: #eef2ff;
              border: 2px solid #c7d2fe;
              border-radius: 10px;
              padding: 20px 25px;
              margin: 20px 0;
            "
          >
            <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a;">
              <strong>IP Address:</strong> ${ip}
            </p>
            <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a;">
              <strong>Device:</strong> ${userAgent}
            </p>
            <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a;">
              <strong>Location:</strong> ${location}
            </p>
            <p style="margin: 0; font-size: 14px; color: #1e3a8a;">
              <strong>Login Time:</strong> ${loginTime}
            </p>
          </div>

          <p
            style="
              font-size: 14px;
              color: #6b7280;
              line-height: 1.6;
              margin: 0 0 20px;
              text-align: center;
            "
          >
            If this was you, you can safely ignore this email. If not, please
            secure your account immediately:
          </p>

          <!-- Action Button -->
          <div style="text-align: center; margin: 25px 0;">
            <a
              href="https://your-app.com/reset-password"
              style="
                display: inline-block;
                padding: 12px 25px;
                background-color: #ef4444;
                color: #fff;
                text-decoration: none;
                border-radius: 6px;
                font-weight: bold;
              "
            >
              Secure My Account
            </a>
          </div>

          <p
            style="
              font-size: 13px;
              color: #6b7280;
              text-align: center;
              margin: 0 0 10px;
            "
          >
            For your security, this link will expire in 24 hours. If you need
            help, please contact our support team.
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
            © ${new Date().getFullYear()} EndBounce Security Team
          </p>
          <p style="font-size: 12px; color: #9ca3af; margin: 5px 0 0;">
            This is an automated message – please do not reply.
          </p>
        </div>
      </div>
    </body>
  </html>
  `,
      });
    }

    console.log("✅ Session user set:", req.session.user);

    res.json({ success: true, user: userData });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    // ✅ Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const email = payload.email;

    // ✅ Look up user
    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    const user = rows[0];

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found. Please sign up first with Google.",
      });
    }

    if (user.is_active === 0) {
      return res.status(403).json({
        success: false,
        message:
          "Your account has been deactivated by the admin. Please contact support.",
      });
    }

    // 🔒 Enforce email verification
    if (
      !user.is_verified ||
      user.is_verified === 0 ||
      user.is_verified === "0"
    ) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in.",
        requiresVerification: true,
        email: user.email,
        redirectTo: "/verify-email",
      });
    }

    // 👉 Handle 2FA flow
    if (user.two_fa_method === "totp" || user.two_fa_method === "email") {
      req.session.pendingUser = {
        id: user.id,
        email: user.email,
        role: user.role,
      };
      return res.json({
        requires2FA: true,
        userId: user.id,
        email: user.email,
        method: user.two_fa_method,
      });
    }

    // ✅ Credits
    const creditsData = await getCreditsByUserId(user.id);
    const credits =
      (creditsData?.total_credits || 0) - (creditsData?.used_credits || 0);

    const userData = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      total_credits: creditsData?.total_credits || 0,
      used_credits: creditsData?.used_credits || 0,
      is_profile_complete: user.is_profile_complete,
    };

    // ✅ Log activity
    await db.query(
      "INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())",
      [user.id, `${user.role} (${user.email}) logged in with Google`]
    );

    // ✅ Set session user
    req.session.user = userData;

    // 🌐 Extract IP and User Agent
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "";
    const userAgent = req.headers["user-agent"] || "";
    const geo = geoip.lookup(ip);
    const location = geo
      ? `${geo.city || "Unknown"}, ${geo.region || ""}, ${geo.country || ""}`
      : "Unknown";

    // 🧠 Check if this IP/device is new
    const [existing] = await db.query(
      "SELECT id FROM login_activity WHERE user_id = ? AND ip_address = ? AND user_agent = ?",
      [user.id, ip, userAgent]
    );

    if (existing.length === 0) {
      // 📝 Save new login activity
      await db.query(
        "INSERT INTO login_activity (user_id, ip_address, user_agent, location) VALUES (?, ?, ?, ?)",
        [user.id, ip, userAgent, location]
      );

      // 📧 Send login alert
      const loginTime = new Date().toLocaleString();
      await sendMail({
        to: user.email,
        subject: "🔐 New Login Detected - EndBounce",
        html: `
  <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>New Login Alert – EndBounce</title>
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
          New Login Detected
        </h2>
        <br />

        <p
          style="
            font-size: 15px;
            color: #374151;
            line-height: 1.6;
            margin: 0 10px 20px;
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
            text-align: center;
          "
        >
          We detected a new login to your EndBounce account from a device we
          don’t recognize. Here are the details:
        </p>

        <!-- Login Details Box -->
        <div
          style="
            background-color: #eef2ff;
            border: 2px solid #c7d2fe;
            border-radius: 10px;
            padding: 20px 25px;
            margin: 20px 0;
          "
        >
          <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a">
            <strong>IP Address:</strong> ${ip}
          </p>
          <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a">
            <strong>Device:</strong> ${userAgent}
          </p>
          <p style="margin: 0 0 10px; font-size: 14px; color: #1e3a8a">
            <strong>Location:</strong> ${location}
          </p>
          <p style="margin: 0; font-size: 14px; color: #1e3a8a">
            <strong>Login Time:</strong> ${loginTime}
          </p>
        </div>

        <p
          style="
            font-size: 14px;
            color: #6b7280;
            line-height: 1.6;
            margin: 0 0 20px;
            text-align: center;
          "
        >
          If this was you, you can safely ignore this email. If not, please
          secure your account immediately:
        </p>

        <!-- Action Button -->
        <div style="text-align: center; margin: 25px 0">
          <a
            href="https://bouncelessemail.com/reset-password"
            style="
              display: inline-block;
              padding: 12px 25px;
              background-color: #ef4444;
              color: #fff;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
            "
          >
            Secure My Account
          </a>
        </div>

        <p
          style="
            font-size: 13px;
            color: #6b7280;
            text-align: center;
            margin: 0 0 10px;
          "
        >
          For your security, this link will expire in 24 hours. If you need
          help, please contact our support team.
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
          © ${new Date().getFullYear()} EndBounce Security Team
        </p>
        <p style="font-size: 12px; color: #9ca3af; margin: 5px 0 0">
          This is an automated message – please do not reply.
        </p>
      </div>
    </div>
  </body>
</html>
  `,
      });
    }

    // ✅ If profile incomplete, flag it
    if (!user.is_profile_complete) {
      return res.json({
        success: true,
        requireProfileCompletion: true,
      });
    }

    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error("❌ Google login error:", err);
    res.status(500).json({ success: false, message: "Google login failed." });
  }
};
