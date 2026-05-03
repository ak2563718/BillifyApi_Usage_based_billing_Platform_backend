import mongoose from "mongoose";

const billingSchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },
    apiId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Api",
        required:true,
    },
    pricePerRequest:{
        type:Number,
        default:0.05,
    },
    totalAmout:{
        type:Number,
    },
    status:{
        type:String,
        enum:["pending","paid"],
        default:'pending,'
    },
    totalRequests:{
        type:Number,
        default:0,
    },
    periodStart: Date,
    periodEnd: Date,
    updatedAt: {
        type: Date,
        default: Date.now,
    },
})

export const Billing = mongoose.model("Billing",billingSchema)