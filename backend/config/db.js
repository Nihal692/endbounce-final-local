// backend/config/db.js
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// force .env one level up from config/
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL || "30"),
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

// optional: log to confirm
console.log("🔌 DB config loaded:", {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  name: process.env.DB_NAME,
});

setInterval(async () => {
  try {
    await db.query("SELECT 1");
    console.log("✅ DB keepalive ping sent at", new Date().toISOString());
  } catch (err) {
    console.error("❌ DB keepalive failed:", err.message);
  }
}, 60000);

export default db;
