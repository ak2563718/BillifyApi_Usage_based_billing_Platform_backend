import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { Api } from "../models/apiModel.js";

export const addapis = asyncHandler(async(req, res, next)=>{
    const ownerId = req.user.id;
    let { baseUrl, endpoint, method, description } = req.body;
    if(!baseUrl || !endpoint || !method || !description){
        return next(new AppError('Please provide all the field', 400))
    }
    baseUrl = baseUrl.toLowerCase().trim();
    endpoint = endpoint.toLowerCase().trim();
    description = description.replace(/\s+/g, " ")

    const apidoc = await Api.create({
        ownerId,
        baseUrl,
        endPoint:endpoint,
        method,
        description,
    })
    res.status(201).json({
        success:true,
        message:'api added successfully',
        apidoc,
    })
})

export const allapis = asyncHandler(async(req, res, next)=>{
    const apidoc = await Api.find({})
    if(!apidoc){
        return next(new AppError('No Api Added', 400))
    }
    res.status(200).json({
        success:true,
        apidoc,
    })
})

export const ownerapiwithId = asyncHandler(async(req, res, next)=>{
    const ownerId = req.user.id;
    if(!ownerId){
        return next(new AppError('Invalid Token', 403))
    }
    const apidoc = await Api.find({ownerId})
    if(!apidoc){
        return next(new AppError("No apis found", 400))
    }
    res.status(200).json({
        success:true,
        apidoc,
    })
})

export const deleteapi = asyncHandler(async(req, res, next)=>{
    const id = req.params.id;
    const apidoc = await Api.findByIdAndDelete(id)
    if(!apidoc){
        return next(new AppError('not apis found', 400))
    }
    res.status(200).json({
        success:true,
        message:"api Deleted successfully"
    })
})

export const updateapi = asyncHandler(async(req, res, next)=>{
    const id = req.params.id;
    let { baseUrl, endPoint, method, description} = req.body;
    if(!baseUrl && !endPoint && !method && !description){
        return next(new AppError('Nothing to update', 400))
    }
    const apidoc = await Api.findOne({id})
    if(apidoc){
        return next(new AppError('Api not found', 400))
    }
    if(baseUrl){
        baseUrl = baseUrl.toLowerCase().trim();
        apidoc.baseUrl = baseUrl;
    }
    if(endPoint){
        endPoint = endPoint.toLowerCase().trim();
        apidoc.endPoint = endPoint;
    }
    if(method){
        apidoc.method = method;
    }
    if(description){
        description = description.replace(/\s+/g, " ")
        apidoc.description = description;
    }
    await apidoc.save();
    res.status(200).json({
        success:true,
        message:'api updated successfully',
        apidoc
    })
})

