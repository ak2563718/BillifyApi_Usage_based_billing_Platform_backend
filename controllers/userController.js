import { asyncHandler } from '../utils/asyncHandler.js'
import { AppError } from '../utils/AppError.js'
import { validateEmail, validatePassword } from '../utils/validate.js';
import {User} from '../models/userModel.js'
import bcrypt from 'bcrypt'
import crypto from 'crypto'
import { ApiKey } from '../models/apikeyModel.js';
import { nanoid } from 'nanoid'
import { accessToken, decodeaccessToken, decoderefreshToken, refreshToken } from '../utils/tokenCreation.js';
import { redis } from '../config/redis.js';




export const createUser = asyncHandler(async(req, res, next)=>{
    let {name, email, password, role} = req.body;
    if(!name || !email || !password ||!role){
        return next(new AppError("Please Provide all Field details", 400))
    }
    role = role.toLowerCase().trim()
    name = name.trim()
    email =  email.trim().toLowerCase()
    password = password.trim()
    validateEmail(email)
    validatePassword(password)

    const found = await User.findOne({email})
    if(found){
        return next(new AppError("User already registered", 400))
    }
    const user = await User.create({
        name,
        email,
        role:role,
        password:await bcrypt.hash(password,10),
    })
    const keyvalue = nanoid(8)
    const key = await ApiKey.create({
        userId:user._id,
        key:"akash_"+ keyvalue,
    })
    const {password:_, ...safedata} = user.toObject()
    res.status(201).json({
        success:true,
        message:"User Created Successfully",
        user:safedata,
        keyvalue,
    })
})


export const loginUser = asyncHandler(async(req, res, next)=>{
    let {email, password } = req.body;
    if(!email || !password  ){
        return next(new AppError("Please provide all role, email & password",400))
    }
    email=email.toLowerCase().trim();
    validateEmail(email)
    const user = await User.findOne({email})
    if(!user){
        return next(new AppError("User not registered",400))
    }
    const matched = await bcrypt.compare(password,user.password)
    if(!matched){
        return next(new AppError("Wrong password", 401))
    }
    const access = await accessToken(user)
    await redis.set('accessToken',access,"EX",'900')
    res.cookie('access',access,{
        httpOnly:true,
        secure:true,
        sameSite:'none',
        maxAge: 15 * 60 *1000,
    })
    const refresh = await refreshToken(user)
    user.refreshToken = refresh;
    await user.save();
    res.cookie('refresh',refresh,{
        httpOnly:true,
        sameSite:'none',
        secure:true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    const { password: _ , ...safedata } = user.toObject()
    res.status(200).json({
        success:true,
        message:"User logged in Successfully",
        user:safedata,
    })
})


export const newAccessToken = asyncHandler(async (req, res, next) => {
    const refreshToken = req.cookies?.refresh;

    if (!refreshToken) {
        return next(new AppError("Refresh token missing", 401));
    }

    const user = await User.findOne({ refreshToken });

    if (!user) {
        return next(new AppError("Invalid refresh token", 401));
    }
    const access = await accessToken(user);

    res.cookie("access", access, {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        maxAge: 15 * 60 * 1000,
    });

    res.status(200).json({
        success: true,
        message: "New access token generated",
    });
});


export const logoutUser = asyncHandler(async(req, res, next)=>{
    const access = req.cookies?.access;
    const refresh = req.cookies?.refresh;
    await redis.del('accessToken')
    res.clearCookie('access',{
        httpOnly:true,
        secure:true,
        sameSite:'none',
    })
    res.clearCookie('refresh',{
        httpOnly:true,
        secure:true,
        sameSite:'none',
    })
    res.status(200).json({
        message:"User logged out",
        success:true,
    })
})


export const checklogin = asyncHandler(async (req, res, next) => {
    const token = req.cookies.access;

    if (!token) {
        return next(new AppError("No token found", 401));
    }

    const decode = decodeaccessToken(token);

    if (!decode) {
        return next(new AppError("Invalid or expired token", 401)); // ✅ FIXED
    }

    const user = await User.findById(decode.id);

    if (!user) {
        return next(new AppError("User not found", 404));
    }

    const { password: _, ...safeData } = user.toObject();

    res.status(200).json({
        success: true,
        message: "User logged in",
        user: safeData
    });
});


export const allusers = asyncHandler(async(req, res, next)=>{
    const user = await User.find({})
    if(!user){
        return next(new AppError('No User found', 400))
    }
    res.status(200).json({
        message:"User found",
        user
    })
})