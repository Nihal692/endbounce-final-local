import db from '../config/db.js';

export const logFeatureUsage = async (userId, feature, actionDetails = null) => {
  try {
    await db.query(
      'INSERT INTO feature_logs (user_id, feature, action_details, created_at) VALUES (?, ?, ?, NOW())',
      [userId, feature, actionDetails]
    );
  } catch (err) {
    console.error('Feature log failed:', err);
  }
};
