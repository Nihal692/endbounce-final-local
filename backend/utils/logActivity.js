import db from '../config/db.js';

export async function logFeatureUsage(userId, feature, details) {
  const description = `${feature.toUpperCase()} - ${details}`;
  try {
    await db.query(
      'INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())',
      [userId, description]
    );
  } catch (err) {
    console.error('Activity log failed:', err);
  }
}
