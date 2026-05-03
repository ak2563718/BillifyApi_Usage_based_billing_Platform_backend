import { asyncHandler } from '../utils/asyncHandler.js'
import { AppError } from '../utils/AppError.js'
import crypto from 'crypto';
import { sendOtptoEmail } from '../config/resend.js';
import { Api } from '../models/apiModel.js';

 const generateOtp = (length = 6) =>{
    const otp = crypto.randomInt(0, Math.pow(10, length)).toString().padStart(length, '0');
    return otp;
}

export const demodata = asyncHandler(async(req, res, next)=>{
    const api = req.originalUrl;
    const found = await Api.findOne({endPoint:api})
    if(!found){
        return next(new AppError("Invalid Api", 400))
    }
   res.json({
    message:'Api Active',
    url:api,
    method:found.method,
   })
})


export const getotp = asyncHandler(async(req, res, next)=>{
    const email = req.query.email;
    const otp = await generateOtp();
    console.log(email,otp)
    await sendOtptoEmail(email,otp);
    res.status(200).json({
        success:true,
        message:"otp send"
    })
})

