import mongoose from "mongoose";

export const dbConnection =async(uri)=>{
    await mongoose.connect(uri)
    .then(()=>console.log('DataBase Connected Sucessfully'))
    .catch((err)=>console.log(err))
}