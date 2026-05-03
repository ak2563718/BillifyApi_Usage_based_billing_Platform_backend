import mongoose from "mongoose";

const usageSchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },
    apiId:{
        type:mongoose.Schema.Types.ObjectId,
        required:true,
    },
    endpoint:{
        type:String,
        required:true,
    },
    status: {
        type: Number,
    },
    responseTime: {
        type: Number,
        required: true,
    },
    method:{
        type:String,
        required:true,
    },
    createdAt:{
        type:Date,
        default:Date.now,
    }
},)

export const Usage = mongoose.model("Usage",usageSchema)