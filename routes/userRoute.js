import express from 'express'
import { allusers, checklogin, createUser, loginUser, logoutUser, newAccessToken } from '../controllers/userController.js';
import {rateLimit} from 'express-rate-limit'
import { apiownerMiddleware, authMiddleware } from '../middleware/authMiddleware.js';

const limiter = rateLimit({
    windowMs : 15 * 60 * 1000,
    max: 5,
    message: "Too many requests from this Ip, please try again after 15 minutes"
})
const router = express.Router()
router.post('/signup',limiter,createUser)
router.post('/login',loginUser)
router.post('/refresh-token',newAccessToken)
router.get('/logout',logoutUser)
router.get('/checklogin',checklogin)
router.get('/alluser',authMiddleware,apiownerMiddleware,allusers)

export default router;