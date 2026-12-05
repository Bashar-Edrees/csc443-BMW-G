import mongoose from 'mongoose';
const ref = {type:mongoose.Schema.Types.ObjectId, ref:'User', required:true};
const claim = new mongoose.Schema({
  claimant:ref,
  proof:{type:String,required:true,trim:true,maxlength:2000},
  status:{type:String,enum:['pending','approved','rejected','withdrawn'],default:'pending'}
},{timestamps:true});
const item = new mongoose.Schema({
  reporter:ref,
  kind:{type:String,enum:['lost','found'],required:true},
  title:{type:String,required:true,trim:true,maxlength:150},
  category:{type:String,required:true,trim:true,maxlength:60},
  description:{type:String,required:true,trim:true,maxlength:3000},
  location:{type:String,required:true,trim:true,maxlength:150},
  date:{type:Date,required:true},
  photo:{type:String,default:''},
  status:{type:String,enum:['open','matched','returned','expired'],default:'open'},
  claims:{type:[claim],default:[]},
  seedKey:{type:String,unique:true,sparse:true}
},{timestamps:true,optimisticConcurrency:true});
item.index({kind:1,status:1,category:1,date:1});
item.index({'claims.claimant':1});
export default mongoose.model('Item',item);
