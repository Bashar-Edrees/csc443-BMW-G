import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {HttpError} from './errors.js';
export function issueToken(user){
  return jwt.sign({},process.env.JWT_SECRET,{subject:String(user._id),expiresIn:'8h',algorithm:'HS256'});
}
export async function optionalAuth(req,res,next){
  const header=req.get('Authorization');
  if(!header)return next();
  let payload;
  try{
    if(!header.startsWith('Bearer '))throw Error();
    payload=jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});
    if(typeof payload.sub!=='string'||! /^[a-f0-9]{24}$/i.test(payload.sub))throw Error();
  }catch{
    return next(new HttpError(401,'Session invalid or expired. Please sign in.'));
  }
  req.user=await User.findById(payload.sub);
  if(!req.user)return next(new HttpError(401,'Account no longer exists.'));
  next();
}
export function requireAuth(req,res,next){
  if(!req.user)return next(new HttpError(401,'Please sign in.'));
  next();
}
