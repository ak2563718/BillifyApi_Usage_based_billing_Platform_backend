import express from 'express'
import { demodata, getotp } from '../controllers/demoController.js';
import { matchkey } from '../middleware/keyMiddlware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { createUsage } from '../controllers/usageConroller.js';

const router = express.Router()
router.use(authMiddleware,matchkey,createUsage,demodata)


export default router;