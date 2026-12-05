import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import Item from './models/Item.js';
import {initialNotices} from './data/phase1.js';
if(!process.env.MONGODB_URI||!process.env.SEED_PASSWORD||process.env.SEED_PASSWORD.length<8||Buffer.byteLength(process.env.SEED_PASSWORD)>72)throw Error('Set MONGODB_URI and SEED_PASSWORD (8–72 bytes).');
await mongoose.connect(process.env.MONGODB_URI);
try{
  const passwordHash=await bcrypt.hash(process.env.SEED_PASSWORD,12);
  // Original sample names retained; synthetic demo accounts avoid using classmates’ actual addresses.
  const accounts={};
  for(const name of ['Miguel Saade','Bashar Idris','George Fayyad','Wassim Chalak']){
    const email='demo.'+name.toLowerCase().replaceAll(' ','.')+'@lau.edu';
    accounts[name]=await User.findOneAndUpdate({email},{$setOnInsert:{name,email,phone:'00000000',passwordHash}},{new:true,upsert:true});
  }
  for(const n of initialNotices){
    await Item.updateOne({seedKey:n.id},{$setOnInsert:{seedKey:n.id,reporter:accounts[n.authorName]._id,kind:n.kind,title:n.title,category:n.category,location:n.location,date:new Date(n.date),description:n.description,status:n.status.toLowerCase(),claims:n.claims.map(c=>({claimant:accounts[c.userName]._id,proof:c.text,status:c.status,createdAt:new Date(c.date)}))}},{upsert:true});
  }
  // An opposite-kind example makes the computed match feature demonstrable.
  await Item.updateOne({seedKey:'demo-match'},{$setOnInsert:{seedKey:'demo-match',reporter:accounts['Wassim Chalak']._id,kind:'lost',title:'Keys with green fob',category:'Keys',location:'Science block, first floor',date:new Date('2026-10-20'),description:'Lost keys near the science block.',status:'open'}},{upsert:true});
  console.log('Seed complete. Demo accounts use demo.<first>.<last>@lau.edu; password from SEED_PASSWORD.');
}finally{await mongoose.disconnect();}
