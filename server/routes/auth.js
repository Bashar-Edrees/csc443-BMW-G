import {Router} from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import {issueToken,requireAuth} from '../middleware/auth.js';
import {HttpError} from '../middleware/errors.js';
const router=Router();
export const publicUser=u=>({id:String(u._id),name:u.name,email:u.email,phone:u.phone,initials:u.name.split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase()});
router.post('/register',async(req,res)=>{
  const {name,email,phone,password}=req.body||{};
  if(typeof name!=='string'||!name.trim()||name.length>100||typeof email!=='string'||!/^[^@\s]+@lau\.edu$/i.test(email.trim())||typeof phone!=='string'||!/^\+?[\d ()-]{7,30}$/.test(phone.trim())||typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72)throw new HttpError(400,'Enter a name, @lau.edu email, valid phone and password (8–72 bytes).');
  const user=await User.create({name,email:email.trim().toLowerCase(),phone,passwordHash:await bcrypt.hash(password,12)});
  res.status(201).json({user:publicUser(user),token:issueToken(user)});
});
router.post('/login',async(req,res)=>{
  const {email,password}=req.body||{};
  if(typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)throw new HttpError(400,'Email and password are required.');
  const user=await User.findOne({email:email.trim().toLowerCase()}).select('+passwordHash');
  if(!user||!await bcrypt.compare(password,user.passwordHash))throw new HttpError(401,'Email and password do not match.');
  res.json({user:publicUser(user),token:issueToken(user)});
});
router.get('/me',requireAuth,(req,res)=>res.json(publicUser(req.user)));
export default router;
