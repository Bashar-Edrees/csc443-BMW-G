import test from 'node:test';
import assert from 'node:assert/strict';
import {createClaim,decide,withdraw,closeItem,matchScore,assertOwner} from '../services/rules.js';
import {itemView} from '../services/serialize.js';
const owner={_id:'owner',name:'Reporter',email:'private@lau.edu',phone:'12345678'};
const a={_id:'a',name:'Alice'},b={_id:'b',name:'Bob'};
const item=()=>({_id:'item',reporter:owner,kind:'found',status:'open',category:'Keys',location:'Science block stairwell',date:new Date('2026-10-20'),claims:[]});
test('owner authorization and self-claim rejection',()=>{
 const i=item();assert.throws(()=>assertOwner(i,a),{status:403});assert.throws(()=>createClaim(i,owner,'proof'),{status:403});
});
test('single approval, competing rejection and matched then returned',()=>{
 const i=item();const c=createClaim(i,a,'proof'),d=createClaim(i,b,'proof');
 assert.throws(()=>decide(i,c,b,'approved'),{status:403});
 decide(i,c,owner,'approved');assert.equal(i.status,'matched');assert.equal(c.status,'approved');assert.equal(d.status,'rejected');
 assert.throws(()=>decide(i,d,owner,'approved'),{status:409});assert.throws(()=>createClaim(i,b,'proof'),{status:409});
 closeItem(i,owner,'returned');assert.equal(i.status,'returned');
});
test('only claimant can withdraw, then can claim again',()=>{
 const i=item();const c=createClaim(i,a,'proof');
 assert.throws(()=>withdraw(i,c,b),{status:403});assert.throws(()=>createClaim(i,a,'duplicate'),{status:409});
 withdraw(i,c,a);assert.equal(c.status,'withdrawn');assert.equal(createClaim(i,a,'new proof').status,'pending');
});
test('expired and returned notices reject new claims',()=>{
 for(const status of ['expired','returned']){const i=item();closeItem(i,owner,status);assert.throws(()=>createClaim(i,a,'proof'),{status:409});}
});
test('matching requires opposite type, open status, same category, near and ≤ seven days',()=>{
 const i=item(),j={...item(),_id:'j',kind:'lost',location:'Science block first floor',date:new Date('2026-10-27')};
 assert.equal(matchScore(i,j),2);
 for(const patch of [{status:'matched'},{kind:'found'},{category:'Bags'},{location:'Library'},{date:'2026-10-28'}])assert.equal(matchScore(i,{...j,...patch}),0);
});
test('contact and private proof visibility',()=>{
 const i=item();i.claims=[{_id:'c',claimant:a,proof:'secret',status:'pending',createdAt:new Date()}];
 assert.equal(itemView(i,b,true).claims.length,0);assert.equal(itemView(i,a,true).contact,undefined);assert.equal(itemView(i,null,true).contact,undefined);
 decide(i,i.claims[0],owner,'approved');assert.equal(itemView(i,a,true).contact.email,owner.email);assert.equal(itemView(i,b,true).contact,undefined);
});
