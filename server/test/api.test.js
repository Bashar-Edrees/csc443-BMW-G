import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import {MongoMemoryServer} from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
let mongo,server,base;
const enabled=process.env.RUN_DB_TESTS==='1';
before(async()=>{
  if(!enabled)return;
  process.env.JWT_SECRET='integration-test-only-key-not-for-deployment';
  if(!process.env.TEST_MONGODB_URI)mongo=await MongoMemoryServer.create({binary:{version:'7.0.24'},instance:{args:['--nounixsocket','--setParameter','diagnosticDataCollectionEnabled=false']}});
  await mongoose.connect(process.env.TEST_MONGODB_URI||mongo.getUri(),{dbName:'mafqoud_test_'+randomUUID().replaceAll('-','')});
  await User.init();await Item.init();
  server=app.listen(0,'127.0.0.1');await once(server,'listening');
  base='http://127.0.0.1:'+server.address().port+'/api';
});
after(async()=>{
  if(server)await new Promise(r=>server.close(r));
  if(mongoose.connection.readyState===1){await mongoose.connection.dropDatabase();await mongoose.disconnect();}
  if(mongo)await mongo.stop();
});
async function request(path,{method='GET',token,body,status=200}={}){
  const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await r.json();assert.equal(r.status,status,JSON.stringify(data));return data;
}
const itemData={kind:'found',title:'Keys',category:'Keys',description:'Found near stairs',location:'Science block stairwell',date:'2026-10-21'};
test('HTTP integration: authentication, CRUD, authorization, claims, privacy, match and reload', {skip:!enabled},async()=>{
 const accounts=[];
 for(const name of ['Alice','Bob','Carol']){
  const body={name,email:name.toLowerCase()+'@lau.edu',phone:'12345678',password:'test-password-strong'};
  const session=await request('/auth/register',{method:'POST',body,status:201});
  assert.ok(session.token);assert.equal(session.user.passwordHash,undefined);
  const stored=await User.findById(session.user.id).select('+passwordHash');assert.notEqual(stored.passwordHash,body.password);assert.ok(await bcrypt.compare(body.password,stored.passwordHash));
  await request('/auth/register',{method:'POST',body,status:409});
  await request('/auth/login',{method:'POST',body:{email:body.email,password:'wrong'},status:401});
  accounts.push(await request('/auth/login',{method:'POST',body:{email:body.email,password:body.password}}));
 }
 const [a,b,c]=accounts.map(x=>x.token);
 await request('/health');
 await request('/items',{method:'POST',body:itemData,status:401});
 const expired=jwt.sign({},process.env.JWT_SECRET,{subject:accounts[0].user.id,expiresIn:-1});
 await request('/auth/me',{token:expired,status:401});
 const n=await request('/items',{method:'POST',token:a,body:{...itemData,reporter:accounts[1].user.id,status:'returned',photo:'data:image/png;base64,iVBORw0KGgo='},status:201});
 assert.equal(n.reporterId,accounts[0].user.id);assert.equal(n.status,'open');assert.equal(n.photo,'data:image/png;base64,iVBORw0KGgo=');
 assert.equal((await request('/items'))[0].photo,undefined);
 const path='/items/'+n.id;
 await request(path,{method:'PATCH',token:b,body:{title:'Stolen'},status:403});
 await request(path,{method:'DELETE',token:b,status:403});
 await request(path,{method:'PATCH',token:a,body:{title:'Updated keys'}});
 assert.equal((await request(path)).title,'Updated keys');
 const other=await request('/items',{method:'POST',token:b,body:{...itemData,kind:'lost',location:'Science block first floor'},status:201});
 assert.equal((await request(path+'/matches'))[0].item.id,other.id);
 await request(path+'/claims',{method:'POST',token:a,body:{proof:'mine'},status:403});
 const bc=await request(path+'/claims',{method:'POST',token:b,body:{proof:'Bob secret'},status:201});
 const bid=bc.claims[0].id;
 await request(path+'/claims',{method:'POST',token:b,body:{proof:'duplicate'},status:409});
 const cc=await request(path+'/claims',{method:'POST',token:c,body:{proof:'Carol secret'},status:201});
 const cid=cc.claims[0].id;
 assert.equal((await request(path)).claims.length,0);
 assert.equal((await request(path,{token:b})).contact,undefined);
 assert.equal((await request(path,{token:b})).claims.length,1);
 await request(path+'/claims/'+bid,{method:'PATCH',token:c,body:{status:'withdrawn'},status:403});
 await request(path+'/claims/'+bid,{method:'PATCH',token:b,body:{status:'approved'},status:403});
 await request(path+'/claims/'+bid,{method:'PATCH',token:b,body:{proof:'Updated proof'}});
 // Two competing approval requests: only one may commit.
 const results=await Promise.all([bid,cid].map(id=>fetch(base+path+'/claims/'+id,{method:'PATCH',headers:{Authorization:'Bearer '+a,'Content-Type':'application/json'},body:JSON.stringify({status:'approved'})})));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const updated=await request(path,{token:a});
 assert.equal(updated.status,'matched');assert.equal(updated.claims.filter(c=>c.status==='approved').length,1);assert.equal(updated.claims.filter(c=>c.status==='rejected').length,1);
 const bobWon=updated.claims.find(c=>c.id===bid).status==='approved';
 const winner=bobWon?b:c,loser=bobWon?c:b;
 assert.equal((await request(path,{token:winner})).contact.email,'alice@lau.edu');
 assert.equal((await request(path,{token:loser})).contact,undefined);
 assert.equal((await request('/claims/mine',{token:winner}))[0].contact.phone,'12345678');
 await request(path+'/claims',{method:'POST',token:loser,body:{proof:'late'},status:409});
 assert.equal((await request(path,{method:'PATCH',token:a,body:{status:'returned'}})).status,'returned');
 await request(path+'/claims',{method:'POST',token:loser,body:{proof:'late'},status:409});
 const op='/items/'+other.id;
 await request(op+'/claims',{method:'POST',token:a,body:{proof:'Maybe mine'},status:201});
 const own=(await request(op,{token:a})).claims[0];
 await request(op+'/claims/'+own.id,{method:'DELETE',token:a});
 assert.equal((await request(op,{token:a})).claims[0].status,'withdrawn');
 await request(op,{method:'PATCH',token:b,body:{status:'expired'}});
 await request(op+'/claims',{method:'POST',token:c,body:{proof:'late'},status:409});
 await request(op,{method:'DELETE',token:b});
 await request(op,{status:404});
 await request('/items/not-a-valid-id',{status:400});
 assert.equal((await request('/items')).length,1);
});

test('seed imports original notices and remains idempotent', {skip:!enabled},async()=>{
 const seed=fileURLToPath(new URL('../seed.js',import.meta.url));
 const uri=process.env.TEST_MONGODB_URI||mongo.getUri();
 const url=new URL(uri);url.pathname='/'+mongoose.connection.name;
 for(let i=0;i<2;i++)execFileSync(process.execPath,[seed],{env:{...process.env,MONGODB_URI:url.toString(),SEED_PASSWORD:'temporary-demo-password'},stdio:'pipe'});
 const seeded=await Item.find({seedKey:{$exists:true}});
 assert.equal(seeded.length,5);
 assert.equal(seeded.find(i=>i.seedKey==='MF-0412').claims.length,2);
 assert.equal(await User.countDocuments({email:/^demo\./}),4);
});
