import {test} from "node:test";
import assert from "node:assert/strict";
import {runProcess} from "../src/runtime/process.ts";
import {gateway} from "../src/runtime/gateway.ts";
test("process captures exit and output",async()=>{const r=await runProcess(process.execPath,["-e","console.log('ok')"],{cwd:process.cwd(),env:{},timeoutMs:5000});assert.equal(r.code,0);assert.equal(r.output.trim(),"ok");});
test("process timeout",async()=>{await assert.rejects(runProcess(process.execPath,["-e","setTimeout(()=>{},10000)"],{cwd:process.cwd(),env:{},timeoutMs:50}),/timeout/);});
test("gateway denies unauthorized and over-budget requests",async()=>{const g=await gateway({endpoint:"https://example.invalid/v1",key:"secret",model:"test",maxRequests:0,maxTokens:0,maxConcurrent:1});try{assert.equal((await fetch(g.url+"/chat/completions",{method:"POST"})).status,401);assert.equal((await fetch(g.url+"/chat/completions",{method:"POST",headers:{authorization:"Bearer "+g.token},body:"{}"})).status,429);}finally{await g.close();}});

test("expired session rejects inference without consuming budget",async()=>{
 const controller=new AbortController();
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"secret",model:"test",maxRequests:60,maxTokens:120000,maxConcurrent:3,signal:controller.signal});
 try{
 controller.abort();
 const results=await Promise.all([1,2,3].map(()=>fetch(g.url+"/chat/completions",{method:"POST",headers:{authorization:"Bearer "+g.token},body:"{}"})));
 for(const response of results){assert.equal(response.status,429);assert.deepEqual(await response.json(),{error:"Session expired"});}
 assert.deepEqual(g.usage(),{requests:0,reserved:0,active:0});
 }finally{await g.close();}
});

test("shared gateway enforces concurrency and cumulative output reservation",async()=>{
 let release!:()=>void;
 const hold=new Promise<void>(resolve=>{release=resolve;});
 let entered=0;
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"secret",model:"test",maxRequests:10,maxTokens:300,maxConcurrent:3},async()=>{
 entered++;await hold;return Response.json({ok:true});
 });
 const send=()=>fetch(g.url+"/chat/completions",{method:"POST",headers:{authorization:"Bearer "+g.token},body:JSON.stringify({max_tokens:100})});
 const pending=[send(),send(),send()];
 try{
 const deadline=Date.now()+5000;
 while(entered<3&&Date.now()<deadline)await new Promise(r=>setTimeout(r,10));
 assert.equal(entered,3);
 const overflow=await send();
 assert.equal(overflow.status,429);
 assert.deepEqual(await overflow.json(),{error:"Concurrency limit"});
 release();
 for(const r of await Promise.all(pending)){assert.equal(r.status,200);await r.json();}
 const exhausted=await send();
 assert.equal(exhausted.status,429);
 assert.deepEqual(await exhausted.json(),{error:"Budget limit"});
 assert.deepEqual(g.usage(),{requests:3,reserved:300,active:0});
 }finally{release();await Promise.allSettled(pending);await g.close();}
});
