import amqp from 'amqplib';
import config from '../config/config.js';
import db from '../config/db.js';

export async function queueVerificationJob(email, userId) {
  const connection = await amqp.connect(config.rabbitMQ);
  const channel = await connection.createChannel();
  await channel.assertQueue(config.queueName, { durable: true });

  const payload = JSON.stringify({ email, userId });
  channel.sendToQueue(config.queueName, Buffer.from(payload), { persistent: true });

  await channel.close();
  await connection.close();
}

export async function pollVerificationResult(email) {
  const [rows] = await db.query('SELECT status FROM email_verifications WHERE email = ?', [email]);
  return rows.length ? rows[0] : null;
}
