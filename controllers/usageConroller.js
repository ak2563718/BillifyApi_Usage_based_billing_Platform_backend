import { asyncHandler } from "../utils/asyncHandler.js"
import { AppError } from "../utils/AppError.js"
import { Api } from '../models/apiModel.js'
import usageQueue from "../bullmq/queue.js"

export const createUsage = asyncHandler(async(req, res, next)=>{
    const date = Date.now();
    const apiendpoint = req.originalUrl;
    console.log(apiendpoint)
    const api = await Api.findOne({endPoint:apiendpoint})
    if(!api){
        return next(new AppError("Api not found", 400))
    }
    console.log(api._id)
    const responseTime = Date.now() - date;
    const data = await usageQueue.add('usage-job',{
        userId: req.user.id,
        apiId: api._id.toString(),
        endpoint: req.originalUrl,
        method:req.method,
        status:res.statusCode,
        responseTime:responseTime,
    })
    res.cookie('data',data,{
        httpOnly:true,
        maxAge:5 * 60 * 1000,
        secure:true,
    })
    next();
})