import express from 'express'
import { addapis, allapis, deleteapi, ownerapiwithId, updateapi } from '../controllers/apiController.js';
import { adminMiddleware, apiownerMiddleware, authMiddleware } from '../middleware/authMiddleware.js';

const router =express.Router();
router.post('/addapi',authMiddleware,apiownerMiddleware,addapis)
router.get('/allapi',allapis)
router.get('/ownerapi',authMiddleware,apiownerMiddleware,ownerapiwithId)
router.delete('/deleteapi/:id',authMiddleware,apiownerMiddleware,deleteapi)
router.patch('/updateapi/:id',authMiddleware,apiownerMiddleware,updateapi)

export default router;