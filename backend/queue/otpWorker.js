import amqp from "amqplib";
import sendMail from "../utils/sendMail.js";

const MAX_RETRIES = 5; // max retry attempts
const BASE_DELAY_MS = 60 * 1000; // 1 min base delay

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startOtpWorker() {
  const conn = await amqp.connect(process.env.RABBITMQ_URL);
  const channel = await conn.createChannel();
  await channel.assertQueue("otp_email_queue", { durable: true });

  console.log("👷 OTP Worker started, waiting for jobs...");

  channel.consume(
    "otp_email_queue",
    async (msg) => {
      if (!msg) return;

      const job = JSON.parse(msg.content.toString());
      const retries = job.retries || 0;

      console.log(`📩 Processing OTP job: ${job.to} (try #${retries + 1})`);

      try {
        await sendMail(job);
        channel.ack(msg); // ✅ success
        console.log(`✅ OTP sent successfully to ${job.to}`);
      } catch (err) {
        console.error(`❌ Failed to send OTP: ${err.message}`);

        if (retries < MAX_RETRIES) {
          const delayMs = BASE_DELAY_MS * Math.pow(2, retries); // exponential backoff
          console.log(
            `⏳ Will retry ${job.to} in ${delayMs / 1000}s (attempt ${
              retries + 1
            }/${MAX_RETRIES})`
          );

          // schedule retry
          setTimeout(() => {
            channel.sendToQueue(
              "otp_email_queue",
              Buffer.from(JSON.stringify({ ...job, retries: retries + 1 })),
              { persistent: true }
            );
          }, delayMs);
        } else {
          console.error(
            `🚨 Max retries reached for ${job.to}, giving up after ${MAX_RETRIES} attempts`
          );
        }

        channel.ack(msg); // remove from queue (we requeued manually if needed)
      }
    },
    { noAck: false }
  );
}

startOtpWorker().catch(console.error);
