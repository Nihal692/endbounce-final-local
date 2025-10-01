import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import db from "../config/db.js";
import transporter from "../utils/mailer.js";
import sendMail from "../utils/sendMail.js";
import { logFeatureUsage } from "../utils/logFeature.js";

const router = express.Router();

// File upload config for original files
const uploadFolder = "uploads/cleaner_files";
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadFolder),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

// ✅ Storage for cleaned files
const cleanedStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const cleanedFolder = "uploads/cleaned";
    if (!fs.existsSync(cleanedFolder)) {
      fs.mkdirSync(cleanedFolder, { recursive: true });
    }
    cb(null, cleanedFolder);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  },
});
const uploadCleaned = multer({ storage: cleanedStorage });

// 📥 User uploads file to clean
router.post("/upload", upload.single("file"), async (req, res) => {
  const file = req.file;
  const userId = req.body.userId;

  if (!file || !userId) {
    return res.status(400).json({ error: "File or userId is missing." });
  }

  try {
    const [result] = await db.execute(
      "INSERT INTO cleaner_files (user_id, file_name, file_status) VALUES (?, ?, ?)",
      [userId, file.filename, "uploaded"]
    );

    // Send email notification
    await sendMail({
      to: [
        "nihal.ahmed@endbounce.com",
        "super.admin@endbounce.com",
        "ashraf@endbounce.com",
      ],
      subject: "📂 New Email Cleaning File Uploaded",
      html: `
        <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>New File Uploaded – EndBounce</title>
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
          style="display: block; margin: 0 auto; max-width: 180px; height: auto"
        />
      </div>

      <!-- Body -->
      <div style="padding: 35px">
        <h2
          style="
            color: #1e3a8a;
            margin: 0 0 15px;
            font-size: 22px;
            text-align: center;
          "
        >
          New File Alert
        </h2>

        <p
          style="
            font-size: 15px;
            color: #374151;
            margin: 0 0 20px;
            text-align: left;
          "
        >
          Hello Team,
        </p>

        <p
          style="
            font-size: 15px;
            color: #374151;
            margin: 0 0 25px;
            text-align: left;
          "
        >
          A new file has been uploaded for cleaning. Please review and process
          it at your earliest convenience.
        </p>

        <!-- File Details -->
        <div
          style="
            background-color: #eef2ff;
            border: 2px solid #c7d2fe;
            border-radius: 10px;
            padding: 20px;
            margin: 25px 0;
          "
        >
          <p style="margin: 0 0 10px; font-size: 15px; color: #1e3a8a">
            <strong>User ID:</strong> ${userId}
          </p>
          <p style="margin: 0; font-size: 15px; color: #1e3a8a">
            <strong>File Name:</strong> ${file.originalname}
          </p>
        </div>

        <p
          style="font-size: 14px; color: #6b7280; text-align: center; margin: 0"
        >
          — EndBounce Management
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

    await logFeatureUsage(
      userId,
      "cleaner",
      `Uploaded file: ${file.originalname}`
    );

    res.json({ success: true, file: file.originalname });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Failed to upload file." });
  }
});

// 🧾 Superadmin fetch all uploaded files
// GET /api/cleaner/all-files
router.get("/all", async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT cf.*, u.email 
      FROM cleaner_files cf
      JOIN users u ON cf.user_id = u.id
      ORDER BY cf.uploaded_at DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error("Failed to fetch cleaner files:", error);
    res.status(500).json({ error: "Failed to fetch cleaner files" });
  }
});

// ✅ Superadmin uploads cleaned file
router.post(
  "/upload-cleaned/:id",
  uploadCleaned.single("file"),
  async (req, res) => {
    const fileId = req.params.id;
    const file = req.file;

    if (!file) return res.status(400).json({ message: "No file uploaded" });

    try {
      const cleanedFileUrl = `/uploads/cleaned/${file.filename}`;

      // ✅ Update the existing record in cleaner_files table
      await db.execute(
        `UPDATE cleaner_files SET file_status = ?, cleaned_file_url = ?, cleaned_file_name = ? WHERE id = ?`,
        ["cleaned", cleanedFileUrl, file.originalname, fileId]
      );

      // ✅ Get user email to notify
      const [userRow] = await db.execute(
        `SELECT u.email FROM users u JOIN cleaner_files cf ON cf.user_id = u.id WHERE cf.id = ?`,
        [fileId]
      );

      if (userRow.length > 0) {
        const email = userRow[0].email;
        await sendMail({
          to: email,
          subject: "✅ Your Cleaned File is Ready for Download!",
          html: `
          <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Cleaned File Ready – EndBounce</title>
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
          style="display: block; margin: 0 auto; max-width: 180px; height: auto"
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
          Your Cleaned File is Ready 🎉
        </h2>

        <p
          style="
            font-size: 15px;
            color: #374151;
            margin: 20px 0;
            text-align: left;
          "
        >
          Hi ${user?.first_name || "there"},
        </p>

        <p
          style="
            font-size: 15px;
            color: #374151;
            margin: 0 0 25px;
            text-align: left;
          "
        >
          Your cleaned email list has been processed successfully and is now
          ready for download.
        </p>

        <!-- Download Button -->
        <div style="margin: 30px 0; text-align: center">
          <a
            href="https://bouncelessemail.com${cleanedFileUrl}"
            style="
              display: inline-block;
              padding: 14px 28px;
              background-color: #4f46e5;
              color: #ffffff;
              text-decoration: none;
              border-radius: 8px;
              font-weight: bold;
              font-size: 16px;
            "
          >
            ⬇️ Download Cleaned File
          </a>
        </div>

        <p
          style="
            font-size: 14px;
            color: #6b7280;
            text-align: center;
            margin: 0 0 15px;
          "
        >
          If you have any questions, feel free to contact our support team
          anytime.
        </p>

        <p
          style="font-size: 14px; color: #6b7280; text-align: center; margin: 0"
        >
          — The EndBounce Team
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
      }

      res.json({ message: "Cleaned file uploaded and user notified" });
    } catch (error) {
      console.error("Cleaned file upload error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

router.get("/user-files/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    const [rows] = await db.execute(
      `SELECT * FROM cleaner_files WHERE user_id = ? ORDER BY uploaded_at DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching user files:", err);
    res.status(500).json({ error: "Failed to fetch user files." });
  }
});

router.get("/download/:id", async (req, res) => {
  const fileId = req.params.id;

  try {
    // Get the file path from DB
    const [rows] = await db.execute(
      `SELECT cleaned_file_url, cleaned_file_name FROM cleaner_files WHERE id = ? AND file_status = 'cleaned'`,
      [fileId]
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ message: "Cleaned file not found or not ready yet" });
    }

    const filePath = path.join(
      "uploads",
      "cleaned",
      path.basename(rows[0].cleaned_file_url)
    );
    res.download(filePath, rows[0].cleaned_file_name || "cleaned-file.csv");
  } catch (err) {
    console.error("Error serving cleaned file:", err);
    res.status(500).json({ message: "Failed to download file" });
  }
});

export default router;
