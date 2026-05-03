import express from 'express';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { Billing } from '../models/billingModel.js';
import { Payment } from '../models/paymentModel.js';
import { handlePaymentSuccess, handlePaymentFailure} from '../controllers/paymentHandler.js'
dotenv.config()

const router = express.Router();

router.post(
  "/razorpay-webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

      const signature = req.headers["x-razorpay-signature"];

      const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(req.body)
        .digest("hex");

      // ❌ Invalid request
      if (signature !== expectedSignature) {
        return res.status(400).json({ message: "Invalid signature" });
      }

      // ✅ Parse event
      const event = JSON.parse(req.body.toString());

      // 👉 Handle different events
      switch (event.event) {
        case "payment.captured":
          await handlePaymentSuccess(event.payload.payment.entity);
          break;

        case "payment.failed":
          await handlePaymentFailure(event.payload.payment.entity);
          break;

        default:
          console.log("Unhandled event:", event.event);
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Webhook error" });
    }
  }
);

export default router;