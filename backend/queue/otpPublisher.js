import amqp from "amqplib";

let channel;

export async function initOtpQueue() {
  const conn = await amqp.connect(process.env.RABBITMQ_URL);
  channel = await conn.createChannel();
  await channel.assertQueue("otp_email_queue", { durable: true });
  console.log("✅ OTP email queue ready");
}

export async function publishOtpEmail(job) {
  if (!channel) throw new Error("RabbitMQ channel not initialized");
  channel.sendToQueue("otp_email_queue", Buffer.from(JSON.stringify(job)), {
    persistent: true,
  });
  console.log("📨 OTP job queued:", job.to);
}
