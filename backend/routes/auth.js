import express from "express";
import { login, googleLogin } from "../controllers/authController.js";
import {
  signup,
  googleSignup,
  completeProfile,
} from "../controllers/signupController.js";
import { verifyOtp } from "../controllers/verifyOtpController.js"; // ✅ NEW
import { resendOtp } from "../controllers/resendOtpController.js";
import loginLimiter from "../middleware/rateLimiter.js";
import {
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
  resendForgotPasswordOtp,
} from "../controllers/forgotPasswordController.js";
const router = express.Router();

// routes/auth.js
router.get("/me", (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        ok: false,
        message: "Not authenticated",
      });
    }

    return res.json({
      ok: true,
      user: req.session.user,
    });
  } catch (err) {
    console.error("[/api/auth/me] error:", err);
    res.status(500).json({ ok: false, message: "Internal server error" });
  }
});

router.post("/login", login);
router.post("/google-login", googleLogin);
router.post("/signup", signup);
router.post("/google-signup", googleSignup); // ✅ New route for Google sign-in/signup
router.post("/complete-profile", completeProfile); // ✅ Enforce profile completion for Google users
router.post("/verify-otp", verifyOtp); // ✅ NEW
router.post("/resend-otp", resendOtp);
router.post("/forgot-password/send-otp", forgotPassword);
router.post("/forgot-password/resend-otp", resendForgotPasswordOtp);
router.post("/forgot-password/verify-otp", verifyForgotPasswordOtp);
router.post("/forgot-password/reset", resetPassword);

// Logout (destroy session)
router.post("/logout", (req, res) => {
  req.session?.destroy(() => {
    res.clearCookie("connect.sid"); // must match cookie name in session()
    res.json({ ok: true });
  });
});

export default router;
