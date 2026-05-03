import { User } from "../models/userModel.js";
import { AppError } from "../utils/AppError.js";
import { decoderefreshToken } from "../utils/tokenCreation.js";



export const authMiddleware = async( req, res, next)=>{
    const token = req.cookies?.access;
    if(!token){
        return next(new AppError("token expired", 401))
    }
    const decode = await decoderefreshToken(token);
    if(!decode){
        return next(new AppError('Invalide token', 401))
    }
    const user = await User.findById(decode.id); 
     if (!user) {
        return next(new AppError("User not found", 404));
    }
    req.user = user;
    req.user.id = user.id;
    next();
}

// check if the user is admin or api owner to access tha api management routes
export const apiownerMiddleware = (req, res, next) => {
    const user = req.user;
    if (user.role !== 'apiowner' && user.role !== 'admin') {
        return next(new AppError('Access denied. Not an API owner', 403));
    }

    next();
};

//admin can visit any route he want but not api owner or user
export const adminMiddleware = (req, res, next)=>{
    const user = req.user;
    if(user.role !== 'admin'){
        return next(new AppError('this route is not for User route', 403))
    }
    next();
}