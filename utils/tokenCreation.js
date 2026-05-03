import  jwt  from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const secret_key = process.env.SECRET_KEY

export const refreshToken =(user)=>{
    return jwt.sign({
        id: user._id,
        name: user.name,
        role:user.role,
        email:user.email,
    },secret_key)
}

export const decoderefreshToken = (token)=>{
        if(!token) return null;
        const decode = jwt.verify(token,secret_key);
        return decode;
}

export const accessToken = (user)=>{
    return jwt.sign({
        id:user._id,
        role:user.role,
    },secret_key)

}

export const decodeaccessToken = (token)=>{
    if(!token) return null;
    const decode = jwt.verify(token,secret_key);
    return decode;
}