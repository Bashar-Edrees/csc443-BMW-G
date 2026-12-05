import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
if(!process.env.MONGODB_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)throw new Error('Set MONGODB_URI and JWT_SECRET (at least 32 characters).');
await mongoose.connect(process.env.MONGODB_URI);
app.listen(process.env.PORT||5000,()=>console.log('Mafqoud API ready'));
