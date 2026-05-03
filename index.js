import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import userRoute from './routes/userRoute.js'
import { dbConnection } from './config/dbConnection.js';
import demoRoute from './routes/demoRoute.js'
import { nanoid } from 'nanoid';
import bcrypt from 'bcrypt'
import { errorMiddleware } from './middleware/errorMiddleware.js'
import apisRoute from './routes/apiRoute.js'
import './bullmq/worker.js'
import './bullmq/billiingWorker.js'
import schedulebilling from './bullmq/billingQueue.js';
import payments from './routes/paymentRoute.js'
import orderRoute from './routes/orderRoute.js'
import dashboardRoute from './routes/dashboardRoute.js'

const app = express()
dotenv.config();

app.use('/webhook',payments)
app.use(express.json());
app.use(express.urlencoded({extended:false}));
app.use(cookieParser())
app.use(cors({
    origin:'http://localhost:5173',
    credentials:true,
}))
app.get('/get',(req,res)=>{
    res.json({message:"Checked"})
})
app.use('/api',userRoute)
app.use('/demoapi',demoRoute)
app.use('/api',apisRoute)
app.use('/api',orderRoute)
app.use('/api',dashboardRoute)

schedulebilling();
app.use(errorMiddleware)
const port = process.env.PORT|| 3300;
const uri = process.env.MONGO_URI ;

app.listen(port,async()=>{
    await dbConnection(uri)
    console.log(`server is running at port ${port}`)
})