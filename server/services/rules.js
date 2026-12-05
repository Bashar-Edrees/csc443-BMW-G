import {HttpError} from '../middleware/errors.js';
export const same=(a,b)=>String(a?._id||a)===String(b?._id||b);
export function assertOwner(item,user){
  if(!same(item.reporter,user))throw new HttpError(403,'Only the reporter can do this.');
}
export function createClaim(item,user,proof){
  if(same(item.reporter,user))throw new HttpError(403,'You cannot claim your own notice.');
  if(item.status!=='open')throw new HttpError(409,'This notice is not open for claims.');
  if(item.claims.some(c=>same(c.claimant,user)&&c.status!=='withdrawn'))throw new HttpError(409,'You already claimed this notice.');
  item.claims.push({claimant:user._id,proof,status:'pending'});
  return item.claims.at(-1);
}
export function decide(item,claim,user,decision){
  assertOwner(item,user);
  if(item.status!=='open'||claim.status!=='pending')throw new HttpError(409,'Only pending claims on open notices can be decided.');
  claim.status=decision;
  if(decision==='approved'){
    item.status='matched';
    for(const c of item.claims)if(c.status==='pending')c.status='rejected';
  }
}
export function withdraw(item,claim,user){
  if(!same(claim.claimant,user))throw new HttpError(403,'Only the claimant can withdraw this claim.');
  if(claim.status!=='pending')throw new HttpError(409,'Only pending claims can be withdrawn.');
  claim.status='withdrawn';
}
export function closeItem(item,user,status){
  assertOwner(item,user);
  if(!['open','matched'].includes(item.status))throw new HttpError(409,'Notice is already closed.');
  if(status==='expired'&&item.status!=='open')throw new HttpError(409,'Matched notices cannot expire.');
  item.status=status;
  for(const c of item.claims)if(c.status==='pending')c.status='rejected';
}
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function zone(location){
  const s=normalize(location);
  const known=['science block','library','cafeteria','gym','security','parking'];
  return known.find(k=>s.includes(k))||s;
}
export function matchScore(a,b){
  if(same(a,b)||a.kind===b.kind||b.status!=='open'||normalize(a.category)!==normalize(b.category)||zone(a.location)!==zone(b.location))return 0;
  const days=Math.abs(new Date(a.date)-new Date(b.date))/86400000;
  return days<=7?(days<=1?4:days<=3?3:2):0;
}
