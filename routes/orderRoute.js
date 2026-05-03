import express from 'express';
import { createpayment } from '../controllers/paymentController.js';

const router = express.Router();
router.post('/createorder',createpayment)

export default router;