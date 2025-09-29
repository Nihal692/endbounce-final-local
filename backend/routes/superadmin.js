// 📁 backend/routes/superadmin.js
import express from 'express';
import db from '../config/db.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import dns from 'dns/promises';

const router = express.Router();

function calculateReputation(usageCount, blacklisted) {
    if (blacklisted) return 10;
    if (usageCount >= 100) return 90;
    if (usageCount >= 50) return 70;
    if (usageCount >= 10) return 50;
    return 30;
  }
  
  function estimateLoad(usageCount) {
    const maxPerHour = 300; // realistic cap
    return Math.min(Math.round((usageCount / maxPerHour) * 100), 100);
  }
  
  async function checkBlacklist(ip) {
    const dnsbls = ['zen.spamhaus.org', 'bl.spamcop.net', 'dnsbl.sorbs.net'];
    const reversedIp = ip.split('.').reverse().join('.');
  
    for (const bl of dnsbls) {
      try {
        await dns.resolve(`${reversedIp}.${bl}`);
        return true; // blacklisted
      } catch {
        continue; // not listed in this one
      }
    }
    return false;
  }
  
  function simulateAvgResponseTime() {
    return Math.floor(Math.random() * 100) + 150; // 150-250 ms
  }
  

// 1. Superadmin Overview Stats
router.get('/overview', async (req, res) => {
  try {
    const [adminRows] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
    const totalUsers = adminRows[0]?.total || 0;

    const [creditRows] = await db.query("SELECT SUM(credits_used) AS total FROM credit_usage_logs");
    const totalCreditsUsed = creditRows[0]?.total || 0;

    const [fileRows] = await db.query("SELECT COUNT(*) AS total FROM cleaner_files");
    const totalFiles = fileRows[0]?.total || 0;

    const [verifRows] = await db.query("SELECT COUNT(*) AS total FROM email_verifications");
    const totalVerifications = verifRows[0]?.total || 0;

    const [featureUsageChart] = await db.query(`
      SELECT feature, COUNT(*) AS count
      FROM feature_logs
      GROUP BY feature
    `);

    const [recentLogs] = await db.query(`
      SELECT description, timestamp
      FROM activity_logs
      ORDER BY timestamp DESC
      LIMIT 10
    `);

    res.json({
      totalUsers,
      totalCreditsUsed,
      totalFiles,
      totalVerifications,
      featureUsageChart,
      recentLogs
    });
  } catch (err) {
    console.error("Error in /superadmin/overview:", err);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

// 2. Admin List with Sub-User Count
router.get('/users', async (req, res) => {
  try {
    const [admins] = await db.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, u.company, u.phone,
             (SELECT COUNT(*) FROM users s WHERE s.created_by = u.id) AS sub_user_count
      FROM users u
      WHERE u.role = 'admin'
    `);

    res.json(admins);
  } catch (err) {
    console.error('Error fetching admin list:', err);
    res.status(500).json({ error: 'Failed to fetch admin list' });
  }
});

// 3. Individual User Details
router.get('/user-details/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const [[user]] = await db.query(`SELECT * FROM users WHERE id = ?`, [userId]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [subUsers] = await db.query(`SELECT * FROM users WHERE created_by = ?`, [userId]);

    const [cleanerFiles] = await db.query(`SELECT * FROM cleaner_files WHERE user_id = ?`, [userId]);

    const [finderLogs] = await db.query(`SELECT * FROM finder_logs WHERE user_id = ?`, [userId]);

    const [verifierLogs] = await db.query(`SELECT * FROM email_verifications WHERE user_id = ?`, [userId]);

    const [creditLogs] = await db.query(`SELECT * FROM credit_usage_logs WHERE admin_id = ? OR used_by = ?`, [userId, userId]);

    const [activityLogs] = await db.query(`SELECT * FROM activity_logs WHERE user_id = ?`, [userId]);

    res.json({ user, subUsers, cleanerFiles, finderLogs, verifierLogs, creditLogs, activityLogs });
  } catch (err) {
    console.error('Error fetching user details:', err);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
});

// GET all activity logs for superadmin (all users)
router.get('/activity-logs', async (req, res) => {
    try {
        const query = `
        SELECT 
          CONCAT('a-', a.id) AS unique_id,
          a.user_id,
          a.description AS detail,
          a.timestamp,
          u.first_name,
          u.last_name,
          u.email,
          u.role
        FROM activity_logs a
        JOIN users u ON a.user_id = u.id
      
        UNION ALL
      
        SELECT 
          CONCAT('f-', f.id) AS unique_id,
          f.user_id,
          CONCAT(f.feature, ' - ', f.action_details) AS detail,
          f.created_at AS timestamp,
          u.first_name,
          u.last_name,
          u.email,
          u.role
        FROM feature_logs f
        JOIN users u ON f.user_id = u.id
      
        ORDER BY timestamp DESC
      `;
  
      const [logs] = await db.query(query);
      res.status(200).json(logs);
    } catch (err) {
      console.error("Error fetching activity logs:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  router.get('/infrastructure-usage', async (req, res) => {
    try {
      const [servers] = await db.query('SELECT * FROM verification_servers');
  
      const enriched = await Promise.all(
        servers.map(async (srv) => {
          const isBlacklisted = await checkBlacklist(srv.ip);
          const reputation = calculateReputation(srv.usage_count, isBlacklisted);
          const currentLoadPercent = estimateLoad(srv.usage_count);
          const avgResponseTime = simulateAvgResponseTime();
  
          return {
            ...srv,
            is_blacklisted: isBlacklisted,
            reputation_score: reputation,
            current_load_percent: currentLoadPercent,
            avg_response_time_ms: avgResponseTime,
            status: isBlacklisted ? 'banned' : srv.status || 'active'
          };
        })
      );
  
      res.json(enriched);
    } catch (err) {
      console.error('Infra error:', err);
      res.status(500).json({ error: 'Infra usage failed' });
    }
  });
  
  router.post('/infrastructure-usage/add', async (req, res) => {
    try {
      const { server_name, domain, ips } = req.body; // ips should be an array of 3
  
      if (!server_name || !domain || !Array.isArray(ips) || ips.length !== 3) {
        return res.status(400).json({ error: 'Invalid payload: 3 IPs required' });
      }
  
      const insertValues = ips.map(ip => [server_name, ip, domain]);
      await db.query(
        'INSERT INTO verification_servers (server_name, ip, domain) VALUES ?',
        [insertValues]
      );
  
      res.json({ message: 'Server and IPs added successfully' });
    } catch (err) {
      console.error('Error adding server:', err);
      res.status(500).json({ error: 'Failed to add server' });
    }
  });
  
  

export default router;
