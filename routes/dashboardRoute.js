import express from 'express'
import { adminMiddleware, apiownerMiddleware, authMiddleware } from '../middleware/authMiddleware.js';
import { getAdminDashboard, getOwnerDashboard, getUserDashboard } from '../controllers/dashboardController.js';

const router = express.Router();
router.get('/apiowner',authMiddleware,apiownerMiddleware,getOwnerDashboard)
router.get('/admindashboard',authMiddleware,adminMiddleware,getAdminDashboard)
router.get('/userdashboard',authMiddleware,getUserDashboard)


export default router;