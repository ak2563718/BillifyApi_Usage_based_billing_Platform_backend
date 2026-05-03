import { Payment } from "../models/paymentModel.js";
import {Billing} from '../models/billingModel.js'

export const handlePaymentSuccess = async (paymentData) => {
  const { id, amount, method } = paymentData;

  const payment = await Payment.findOne({
    orderId: paymentData.order_id,
  });

  if (!payment) return;

  // ⚠️ Idempotency check
  if (payment.status === "success") return;

  payment.status = "success";
  payment.transactionId = id;
  payment.paymentMethod = method;
  payment.paidAt = new Date();

  await payment.save();

  // ✅ Update Billing
  await Billing.findByIdAndUpdate(payment.billingId, {
    status: "paid",
  });
};


export const handlePaymentFailure = async (paymentData) => {
  const payment = await Payment.findOne({
    razorpayOrderId: paymentData.order_id,
  });
  if (!payment) return;

  payment.status = "failed";
  payment.failureReason =
    paymentData.error_description || "Payment failed";
  await payment.save();
};