import {Router} from 'express';
import Item from '../models/Item.js';
import {requireAuth} from '../middleware/auth.js';
import {same} from '../services/rules.js';
import {claimView,itemView} from '../services/serialize.js';
const router=Router();
router.get('/mine',requireAuth,async(req,res)=>{
  const items=await Item.find({'claims.claimant':req.user._id}).populate('reporter','name email phone').populate('claims.claimant','name');
  res.json(items.flatMap(i=>i.claims.filter(c=>same(c.claimant,req.user)).map(c=>({...claimView(c),item:itemView(i,req.user),...(c.status==='approved'?{contact:{name:i.reporter.name,email:i.reporter.email,phone:i.reporter.phone}}:{})}))));
});
export default router;
