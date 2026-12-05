import {same} from './rules.js';
export const dateOnly=d=>new Date(d).toISOString().slice(0,10);
const initials=n=>n.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
export const claimView=c=>({id:String(c._id),claimantId:String(c.claimant._id||c.claimant),name:c.claimant.name||'Campus user',initials:initials(c.claimant.name||'Campus user'),proof:c.proof,status:c.status,date:dateOnly(c.createdAt)});
export function itemView(item,user,detail=false){
  const owner=!!user&&same(item.reporter,user);
  const ownClaim=user&&item.claims.find(c=>same(c.claimant,user)&&c.status==='approved');
  return {id:String(item._id),kind:item.kind,title:item.title,category:item.category,location:item.location,date:dateOnly(item.date),description:item.description,photo:detail?item.photo:undefined,status:item.status,reporterId:String(item.reporter._id||item.reporter),authorName:item.reporter.name||'Campus user',createdAt:item.createdAt,claimsCount:item.claims.filter(c=>c.status!=='withdrawn').length,
    ...(detail?{claims:item.claims.filter(c=>owner||(user&&same(c.claimant,user))).map(claimView)}:{}),
    ...(detail&&(owner||ownClaim)?{contact:{name:item.reporter.name,email:item.reporter.email,phone:item.reporter.phone}}:{})};
}
