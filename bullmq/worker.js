import { Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { Usage } from "../models/usageModel.js";
import mongoose from "mongoose";
import dotenv from 'dotenv';
dotenv.config();

await mongoose.connect(process.env.MONGO_URI)
console.log('database connect for worker')


const worker = new Worker(
    'usage-queue',
    async (job) =>{
        console.log('data recieved now')
        const data = job.data;

        await Usage.create({
            userId:data.userId,
            apiId:data.apiId,
            endpoint:data.endpoint,
            status:data.status,
            responseTime:data.responseTime,
            method:data.method,
        });
        console.log("usage logged")
    },
    {connection:redis}
);
worker.on("failed", (job, err) => {
  console.error("❌ Job failed:", err);
});