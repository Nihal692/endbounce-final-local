// export default {
//   rabbitMQ: 'amqp://endbounce-admin:Endbounce%403122@185.142.34.62:5672',
//   queueName: 'email_verification_queue_v5',
//   // other config keys...
// };

// backend/config/config.js
export default {
  // RabbitMQ connection string (we’ll read from .env first)
  rabbitMQ:
    process.env.RABBITMQ_URL ||
    "amqp://endbounce-admin:Endbounce%403122@185.142.34.62:5672",

  // Queue name the MAIN APP publishes chunks to (keep your current name as default)
  // (When we add the Router later, we’ll just change QUEUE_NAME in .env.)
  queueName: process.env.QUEUE_NAME || "email_verification_queue_v5",

  // Optional: default chunk size if caller doesn't pass chunk_size in body
  defaultChunkSize: Number(process.env.VERIFY_CHUNK_SIZE || 100),
};
