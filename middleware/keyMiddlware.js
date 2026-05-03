import { ApiKey } from '../models/apikeyModel.js'
import crypto from 'crypto'
// get the key from the user header and match with the database if found then allow access otherwise deny access
export const matchkey = async(req, res, next)=>{
    const key = req.headers['x-api-key'];
    if(!key){
        return res.status(401).json({
            success:false,
            message:"Api key is missing", 
        })
    }
        const found = await ApiKey.findOne({key})
        if(!found){
            return res.status(400).json({
                success:false,
                message:"Api key does not matched"
            })
        }
        if(found.status !== 'active'){
            return res.status(400).json({
                success:false,
                message:"Api key is not active"
            })
        } 
        next();
    
}