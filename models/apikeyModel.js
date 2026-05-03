import mongoose from "mongoose";

const apikeySchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        default:null,
    },
    key:{
        type:String,
        required:true,
    },
    status:{
        type:String,
        enum:['active','expired'],
        default:'active',
    }
},{timestamps:true})

export const ApiKey = mongoose.model("ApiKey",apikeySchema)