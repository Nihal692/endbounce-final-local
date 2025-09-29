import { OAuth2Client } from "google-auth-library";
import db from "../config/db.js";
import bcrypt from "bcrypt";
import { sendOtpEmail } from "../utils/mailer.js"; // adjust path if needed
import { blockedESPs } from "../lib/blockedESPs.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const signup = async (req, res) => {
  const { first_name, last_name, email, password, title, company, phone } =
    req.body;

  // ✅ Validate required fields
  if (
    !first_name ||
    !last_name ||
    !email ||
    !password ||
    !title ||
    !company ||
    !phone
  ) {
    return res.status(400).json({
      success: false,
      message:
        "All fields are required: first name, last name, email, password, title, company, and phone.",
    });
  }

  // ✅ Validate email format
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address.",
    });
  }

  // ✅ Block free/public email providers
  const domain = email.split("@")[1]?.toLowerCase();
  if (blockedESPs.includes(domain)) {
    return res.status(403).json({
      success: false,
      message:
        "Please use your official company email. Free providers (Gmail, Yahoo, Outlook, etc.) are not allowed.",
    });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    // ✅ Check if email already exists (active OR inactive)
    const [existing] = await db.execute(
      "SELECT id, is_active FROM users WHERE email = ?",
      [email]
    );

    if (existing.length > 0) {
      const user = existing[0];

      if (user.is_active === 0) {
        return res.status(403).json({
          success: false,
          message:
            "Your account has been deactivated. Please contact your admin to reactivate your account.",
        });
      }

      return res.status(400).json({
        success: false,
        message:
          "This email is already registered. Please log in or use a different email.",
      });
    }

    // ✅ Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    const signupMethod = "manual";
    const isProfileComplete = 1;

    const [result] = await db.execute(
      `INSERT INTO users 
   (first_name, last_name, email, password, title, company, phone, role, is_verified, otp_code, signup_method, is_profile_complete) 
   VALUES (?, ?, ?, ?, ?, ?, ?, "admin", ?, ?, ?, ?)`,
      [
        first_name,
        last_name,
        email,
        hashedPassword,
        title,
        company,
        phone,
        false, // is_verified
        otp, // otp_code
        signupMethod, // signup_method
        isProfileComplete, // is_profile_complete
      ]
    );

    const user_id = result.insertId;

    // ✅ Assign 100 free credits
    await db.execute(
      "INSERT INTO credits (user_id, total_credits, used_credits) VALUES (?, 100, 0)",
      [user_id]
    );

    // ✅ Set session so /me works
    req.session.user = {
      id: user_id,
      email,
      role: "admin",
      is_profile_complete: Number(isProfileComplete),
    };

    // ✅ Send OTP to user's email
    await sendOtpEmail(email, otp, "signup");

    res.status(200).json({
      success: true,
      message: "Signup successful. OTP sent to your email.",
    });
  } catch (err) {
    console.error("❌ Signup error:", err);
    res.status(500).json({
      success: false,
      message: "Something went wrong on our end. Please try again later.",
    });
  }
};

export const googleSignup = async (req, res) => {
  try {
    const { token } = req.body;

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    const email = payload.email;
    const domain = email.split("@")[1]?.toLowerCase();

    // ✅ Block free providers
    if (blockedESPs.includes(domain)) {
      return res.status(403).json({
        success: false,
        message: "Please use your company email. Free providers not allowed.",
      });
    }

    // ✅ Check if user already exists
    const [existing] = await db.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    let user;
    if (existing.length > 0) {
      user = existing[0];
    } else {
      const role = "admin";
      const isVerified = 1; // Google = verified
      const signupMethod = "google";
      const isProfileComplete = 0; // must complete later

      // ✅ Fallback dummy password (user must set real password in completeProfile)
      const dummyPassword = await bcrypt.hash(Math.random().toString(36), 12);

      const [result] = await db.execute(
        `INSERT INTO users 
         (first_name, last_name, email, password, title, company, phone, role, is_verified, otp_code, signup_method, is_profile_complete) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          null, // first_name
          null, // last_name
          email,
          dummyPassword,
          null, // title
          null, // company
          null, // phone
          role,
          isVerified,
          null, // otp_code not needed
          signupMethod,
          isProfileComplete,
        ]
      );

      const user_id = result.insertId;

      // ✅ Assign free credits
      await db.execute(
        "INSERT INTO credits (user_id, total_credits, used_credits) VALUES (?, 100, 0)",
        [user_id]
      );

      user = {
        id: user_id,
        email,
        role,
        is_profile_complete: isProfileComplete,
      };
    }

    // ✅ Ensure session consistency
    req.session.user = {
      id: user.id,
      email: user.email,
      role: user.role || "admin",
      is_profile_complete: Number(user.is_profile_complete), // normalize to 0/1
    };

    res.json({
      success: true,
      requireProfileCompletion: !req.session.user.is_profile_complete,
    });
  } catch (err) {
    console.error("❌ Google signup error:", err);
    res.status(500).json({ success: false, message: "Google signup failed." });
  }
};

export function ensureProfileComplete(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (!req.session.user.is_profile_complete) {
    return res.status(403).json({ message: "Profile incomplete" });
  }
  next();
}

export const completeProfile = async (req, res) => {
  try {
    if (!req.session.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const { first_name, last_name, title, company, phone, password } = req.body;
    const userId = req.session.user.id;

    // ✅ Validate required fields
    if (
      !first_name ||
      !last_name ||
      !title ||
      !company ||
      !phone ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "First name, last name, title, company, phone and passwword are required.",
      });
    }

    // ✅ Hash password (mandatory)
    if (password.trim().length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await db.execute(
      `UPDATE users 
       SET first_name=?, last_name=?, title=?, company=?, phone=?, password=?, is_profile_complete=1 
       WHERE id=?`,
      [first_name, last_name, title, company, phone, hashedPassword, userId]
    );

    // ✅ Update session
    req.session.user = {
      ...req.session.user,
      first_name,
      last_name,
      title,
      company,
      phone,
      is_profile_complete: 1,
    };

    res.json({
      success: true,
      message: "Profile completed successfully.",
    });
  } catch (err) {
    console.error("❌ Complete profile error:", err);
    res.status(500).json({
      success: false,
      message: "Something went wrong while completing profile.",
    });
  }
};
