import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import jwt from 'jsonwebtoken';
import app from '../app.js';
test('HTTP middleware: JSON errors, auth failures, 404 and CORS',async()=>{
 process.env.JWT_SECRET='test-only-secret-long-enough-for-http-tests';
 process.env.FRONTEND_ORIGINS='http://localhost:5173';
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 try{
   const cases=[
     ['/api/items',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'},401],
     ['/api/items',{headers:{Authorization:'Bearer garbage'}},401],
     ['/api/items',{headers:{Authorization:'Bearer '+jwt.sign({},process.env.JWT_SECRET,{subject:'012345678901234567890123',expiresIn:-1})}},401],
     ['/api/nonexistent',{},404],
     ['/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"name":'},400],
     ['/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'},400],
     ['/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'},400],
   ];
   for(const [path,options,status] of cases){
     const response=await fetch(base+path,options);assert.equal(response.status,status);assert.equal(typeof (await response.json()).message,'string');
   }
   const preflight=await fetch(base+'/api/items',{method:'OPTIONS',headers:{Origin:'http://localhost:5173','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});
   assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'http://localhost:5173');
   const wrong=await fetch(base+'/api/health',{headers:{Origin:'https://unapproved.example'}});assert.equal(wrong.headers.get('access-control-allow-origin'),null);
 }finally{await new Promise(r=>server.close(r));}
});
