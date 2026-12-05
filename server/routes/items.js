import {Router} from 'express';
import mongoose from 'mongoose';
import Item from '../models/Item.js';
import {requireAuth} from '../middleware/auth.js';
import {HttpError} from '../middleware/errors.js';
import {assertOwner,createClaim,decide,withdraw,closeItem,matchScore,same} from '../services/rules.js';
import {itemView} from '../services/serialize.js';
const router=Router();
const populate=q=>q.populate('reporter','name email phone').populate('claims.claimant','name');
async function load(id){
  if(!mongoose.isValidObjectId(id))throw new HttpError(400,'Invalid notice ID.');
  const item=await Item.findById(id);
  if(!item)throw new HttpError(404,'Notice not found.');
  return item;
}
async function response(item,user){return itemView(await populate(Item.findById(item._id)),user,true);}
function fields(body,partial=false){
  const out={};
  for(const [key,max] of Object.entries({kind:5,title:150,category:60,location:150,description:3000,date:10})){
    if(partial&&body[key]===undefined)continue;
    const v=body[key];
    if(typeof v!=='string'||!v.trim()||v.length>max)throw new HttpError(400,'Invalid '+key+'.');
    out[key]=v.trim();
  }
  if(out.kind&&!['lost','found'].includes(out.kind))throw new HttpError(400,'Invalid kind.');
  if(out.date){
    const d=new Date(out.date);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(out.date)||isNaN(d)||d.toISOString().slice(0,10)!==out.date||d.toISOString().slice(0,10)>new Date().toISOString().slice(0,10))throw new HttpError(400,'Enter a valid date not in the future.');
  }
  if(body.photo!==undefined){
    if(typeof body.photo!=='string'||body.photo.length>1400000||(body.photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(body.photo)))throw new HttpError(400,'Photo must be a JPEG, PNG or WebP under 1 MB.');
    out.photo=body.photo;
  }
  return out;
}
router.get('/',async(req,res)=>{
  const items=await Item.find().select('-photo').sort({createdAt:-1}).populate('reporter','name');
  res.json(items.map(i=>itemView(i,req.user)));
});
router.get('/:id',async(req,res)=>res.json(await response(await load(req.params.id),req.user)));
router.get('/:id/matches',async(req,res)=>{
  const item=await load(req.params.id);
  const candidates=await Item.find({kind: item.kind==='lost'?'found':'lost',status:'open'}).select('-photo').populate('reporter','name');
  res.json(candidates.map(c=>({item:itemView(c,req.user),score:matchScore(item,c)})).filter(c=>c.score>0).sort((a,b)=>b.score-a.score));
});
router.post('/',requireAuth,async(req,res)=>{
  const item=await Item.create({...fields(req.body||{}),reporter:req.user._id});
  res.status(201).json(await response(item,req.user));
});
router.patch('/:id',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  assertOwner(item,req.user);
  const body=req.body||{};
  if(body.status!==undefined){
    if(!['returned','expired'].includes(body.status))throw new HttpError(400,'Only returned or expired may be set directly.');
    closeItem(item,req.user,body.status);
  }
  Object.assign(item,fields(body,true));
  await item.save();
  res.json(await response(item,req.user));
});
router.delete('/:id',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  assertOwner(item,req.user);
  const result=await Item.deleteOne({_id:item._id,__v:item.__v});
  if(!result.deletedCount)throw new HttpError(409,'Notice changed. Retry.');
  res.json({message:'Notice deleted.'});
});
router.post('/:id/claims',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  const proof=req.body?.proof;
  if(typeof proof!=='string'||!proof.trim()||proof.length>2000)throw new HttpError(400,'Provide proof (1–2000 characters).');
  createClaim(item,req.user,proof.trim());
  await item.save();
  res.status(201).json(await response(item,req.user));
});
router.get('/:id/claims',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  res.json((await response(item,req.user)).claims);
});
router.get('/:id/claims/:claimId',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  const c=item.claims.id(req.params.claimId);
  if(!c)throw new HttpError(404,'Claim not found.');
  if(!same(item.reporter,req.user)&&!same(c.claimant,req.user))throw new HttpError(403,'Claim is private.');
  res.json((await response(item,req.user)).claims.find(x=>x.id===String(c._id)));
});
router.patch('/:id/claims/:claimId',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  const c=item.claims.id(req.params.claimId);
  if(!c)throw new HttpError(404,'Claim not found.');
  const {status,proof}=req.body||{};
  if(status==='withdrawn')withdraw(item,c,req.user);
  else if(['approved','rejected'].includes(status))decide(item,c,req.user,status);
  else if(status===undefined&&typeof proof==='string'&&proof.trim()&&proof.length<=2000){
    if(!same(c.claimant,req.user))throw new HttpError(403,'Only the claimant can edit proof.');
    if(c.status!=='pending'||item.status!=='open')throw new HttpError(409,'Only pending claims can be edited.');
    c.proof=proof.trim();
  }else throw new HttpError(400,'Invalid claim update.');
  await item.save();
  res.json(await response(item,req.user));
});
router.delete('/:id/claims/:claimId',requireAuth,async(req,res)=>{
  const item=await load(req.params.id);
  const c=item.claims.id(req.params.claimId);
  if(!c)throw new HttpError(404,'Claim not found.');
  withdraw(item,c,req.user);await item.save();
  res.json(await response(item,req.user));
});
export default router;
