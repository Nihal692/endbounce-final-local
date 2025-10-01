import express from "express";
import multer from "multer";
import db from "../config/db.js";
import transporter from "../utils/mailer.js";
import axios from "axios";
import fs from "fs";
import FormData from "form-data";
import sendMail from "../utils/sendMail.js";

const router = express.Router();

// Multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads/helpdesk_files",
    filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`),
  }),
});

let zohoTokenCache = {
  accessToken: null,
  lastRefreshed: 0,
};

async function zohoRequest(config) {
  try {
    if (
      !zohoTokenCache.accessToken ||
      Date.now() - zohoTokenCache.lastRefreshed > 50 * 60 * 1000 // >50 min old
    ) {
      zohoTokenCache.accessToken = await getFreshZohoToken();
      zohoTokenCache.lastRefreshed = Date.now();
    }

    config.headers = {
      ...(config.headers || {}),
      Authorization: `Zoho-oauthtoken ${zohoTokenCache.accessToken}`,
    };

    return await axios(config);
  } catch (err) {
    const errorData = err.response?.data;
    // ✅ Handle both 401 and INVALID_OAUTH gracefully
    if (
      err.response?.status === 401 ||
      errorData?.errorCode === "INVALID_OAUTH" ||
      errorData?.errorCode === "INVALID_TOKEN"
    ) {
      zohoTokenCache.accessToken = await getFreshZohoToken();
      config.headers.Authorization = `Zoho-oauthtoken ${zohoTokenCache.accessToken}`;
      return await axios(config); // retry once
    }
    throw err;
  }
}

// Helper to refresh Zoho token
async function getFreshZohoToken() {
  try {
    const res = await axios.post(
      "https://accounts.zoho.in/oauth/v2/token",
      null,
      {
        params: {
          refresh_token: process.env.ZOHO_REFRESH_TOKEN,
          client_id: process.env.ZOHO_CLIENT_ID,
          client_secret: process.env.ZOHO_CLIENT_SECRET,
          grant_type: "refresh_token",
        },
      }
    );
    return res.data.access_token;
  } catch (err) {
    console.error(
      "Failed to refresh Zoho token:",
      err.response?.data || err.message
    );
    throw err;
  }
}

// 📋 GET /api/helpdesk/list
router.get("/list", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM helpdesk_requests ORDER BY created_at DESC"
    );
    res.json({ tickets: rows });
  } catch (err) {
    console.error("Error fetching tickets:", err.message);
    res.status(500).json({ error: "Failed to fetch tickets" });
  }
});

// 📬 POST /api/helpdesk/request
router.post("/request", upload.single("file"), async (req, res) => {
  const { name, email, subject, message } = req.body;
  const file = req.file;
  const departmentId = process.env.ZOHO_DEPARTMENT_ID;

  try {
    // 1️⃣ Create ticket
    const zohoResponse = await zohoRequest({
      method: "post",
      url: "https://desk.zoho.in/api/v1/tickets",
      data: {
        subject,
        description: message,
        email,
        contact: { lastName: name || "User" },
        departmentId,
        priority: "High",
        status: "Open",
      },
      headers: { "Content-Type": "application/json" },
    });

    const ticketId = zohoResponse.data.id;

    if (!ticketId) {
      throw new Error("Zoho did not return a valid ticket ID");
    }

    // 2️⃣ Attach file if present
    if (file) {
      const formData = new FormData();
      formData.append("file", fs.createReadStream(file.path));

      await zohoRequest({
        method: "post",
        url: `https://desk.zoho.in/api/v1/tickets/${ticketId}/attachments`,
        data: formData,
        headers: formData.getHeaders(),
      });
    }

    // 3️⃣ Log locally
    await db.query(
      "INSERT INTO helpdesk_requests (zoho_ticket_id, name, email, subject, message, attachment, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        ticketId,
        name,
        email,
        subject,
        message,
        file ? file.filename : null,
        "Open",
      ]
    );

    // 4️⃣ Notify via email
    await sendMail({
      to: ["support@endbounce.com"],
      subject: `[Help Desk] ${subject}`,
      html: `
  <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>EndBounce Support Request</title>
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
        max-width: 650px;
        margin: auto;
        background: #ffffff;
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
          style="display: block; margin: 0 auto; max-width: 180px; height: auto"
        />
        <p style="margin: 8px 0 0; font-size: 14px; color: #6b7280">
          Email Intelligence Platform
        </p>
      </div>

      <!-- Body -->
      <div style="padding: 35px">
        <h2
          style="
            color: #1e3a8a;
            margin: 0 0 25px;
            font-size: 20px;
            text-align: center;
          "
        >
          New Support Request Received
        </h2>

        <!-- Info Section -->
        <div style="margin: 20px 0">
          <div
            style="
              background: #f8fafc;
              padding: 12px 15px;
              border-left: 4px solid #4f46e5;
              border-radius: 6px;
              margin-bottom: 12px;
            "
          >
            <strong style="font-size: 13px; color: #6b7280; display: block"
              >Name</strong
            >
            <span style="font-size: 15px; color: #1f2937">${name}</span>
          </div>
          <div
            style="
              background: #f8fafc;
              padding: 12px 15px;
              border-left: 4px solid #4f46e5;
              border-radius: 6px;
              margin-bottom: 12px;
            "
          >
            <strong style="font-size: 13px; color: #6b7280; display: block"
              >Email</strong
            >
            <span style="font-size: 15px; color: #1f2937">${email}</span>
          </div>
          <div
            style="
              background: #f8fafc;
              padding: 12px 15px;
              border-left: 4px solid #4f46e5;
              border-radius: 6px;
              margin-bottom: 12px;
            "
          >
            <strong style="font-size: 13px; color: #6b7280; display: block"
              >Subject</strong
            >
            <span style="font-size: 15px; color: #1f2937">${subject}</span>
          </div>
          <div
            style="
              background: #f8fafc;
              padding: 12px 15px;
              border-left: 4px solid #4f46e5;
              border-radius: 6px;
            "
          >
            <strong style="font-size: 13px; color: #6b7280; display: block"
              >Date</strong
            >
            <span style="font-size: 15px; color: #1f2937">
              ${new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
        </div>

        <!-- Message -->
        <div style="margin: 30px 0">
          <p
            style="
              font-size: 14px;
              color: #6b7280;
              margin-bottom: 10px;
              text-transform: uppercase;
              font-weight: 600;
            "
          >
            Message
          </p>
          <div
            style="
              background: #f8fafc;
              padding: 18px;
              border: 1px solid #e5e7eb;
              border-radius: 8px;
              font-size: 15px;
              color: #374151;
              line-height: 1.6;
            "
          >
            ${message}
          </div>
        </div>

        <p
          style="font-size: 14px; color: #6b7280; text-align: center; margin: 0"
        >
          This request was submitted via the EndBounce Help Desk form. Please
          respond within 24 hours.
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
      attachments: file
        ? [{ filename: file.originalname, path: file.path }]
        : [],
    });

    // await transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: "Support request sent successfully.",
      ticket: zohoResponse.data,
    });
  } catch (err) {
    console.error("Help Desk Error:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to create Zoho Desk ticket." });
  }
});

// 🔄 Auto-refresh Zoho token every 10 minutes
setInterval(async () => {
  try {
    const newToken = await getFreshZohoToken();
    zohoTokenCache.accessToken = newToken;
    zohoTokenCache.lastRefreshed = Date.now();
    console.log(
      "✅ Zoho token refreshed automatically:",
      zohoTokenCache.accessToken.slice(0, 10) + "..."
    );
    console.log(
      "✅ Zoho token refreshed automatically:",
      new Date().toISOString()
    );
  } catch (err) {
    console.error("❌ Failed to auto-refresh Zoho token:", err.message);
  }
}, 10 * 60 * 1000); // 10 minutes

export default router;
