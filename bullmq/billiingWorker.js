import { Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { Usage } from "../models/usageModel.js";
import { Billing } from "../models/billingModel.js";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);
console.log("✅ DB connected (worker)");

const generateBilling = async () => {
  console.log("⏳ Running billing job at:", new Date());

  // ✅ Aggregate ALL usage (not time window)
  const result = await Usage.aggregate([
    {
      $group: {
        _id: {
          userId: "$userId",
          apiId: "$apiId",
        },
        totalRequests: { $sum: 1 },
      },
    },
  ]);

  console.log("Aggregation result:", result);

  const pricePerRequest = 0.05;
  

  for (let item of result) {
    const totalprice = item.totalRequests * pricePerRequest;
    console.log(totalprice)
    await Billing.updateOne(
      {
        userId: item._id.userId,
        apiId: item._id.apiId,
      },
      {
        $set: {
          totalRequests: item.totalRequests,
          pricePerRequest,
          totalAmout: totalprice,
          updatedAt: new Date(),
        },
      },
      {
        upsert: true, // 🔥 create if not exists
      }
    );
  }

  console.log("✅ Billing updated");
};

const worker = new Worker(
  "billingQueue",
  async () => {
    await generateBilling();
  },
  { connection: redis }
);

worker.on("completed", () => {
  console.log("✅ Job completed");
});

worker.on("failed", (job, err) => {
  console.error("❌ Job failed:", err);
});