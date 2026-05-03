import { asyncHandler } from '../utils/asyncHandler.js'
import { AppError } from '../utils/AppError.js'
import { Payment } from '../models/paymentModel.js';
import Razorpay from 'razorpay';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export const createpayment = asyncHandler(async(req, res, next)=>{
     let { amount, userId, billingId } = req.body;
      amount = Math.floor(amount)
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    });

    // 🔥 Save payment BEFORE payment happens
    await Payment.create({
      userId,
      billingId,
      amount,
      orderId: order.id,
      status: "pending",
    });

    res.json(order);
})