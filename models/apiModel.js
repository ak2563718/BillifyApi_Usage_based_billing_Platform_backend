import mongoose from 'mongoose';

const apiSchema = new mongoose.Schema({
    ownerId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    }, 
    baseUrl:{
        type:String,
        required:true,
    },
    endPoint:{
        type:String,
        required:true,
    },
    method:{
        type:String,
        enum:['GET','POST'],
        required:true,
    },
    description:{
        type:String,
        required:true,
    },
},{timestamps:true})

export const Api = mongoose.model("Api",apiSchema)