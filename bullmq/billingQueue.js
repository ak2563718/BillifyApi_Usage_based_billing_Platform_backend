import { Queue } from "bullmq";
import { redis } from "../config/redis.js";

export const billingQueue = new Queue("billingQueue", {
  connection: redis,
});

 async function scheduleBilling() {
  await billingQueue.add(
    "generate-billing",
    {},
    {
      repeat: {
        pattern: "* * * * *", // every 1 minute
      },
      jobId: "billing-job",
    }
  );

  console.log("✅ Billing scheduled every 1 minute");
}

export default scheduleBilling;