import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {gateway} from "../src/runtime/gateway.ts";
import {relay} from "../src/runtime/relay.ts";
import {workerProxy} from "../src/runtime/worker-proxy.ts";
test("socket transport preserves gateway budget enforcement",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"swarm-relay-"));
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"secret",model:"test",maxRequests:0,maxTokens:0,maxConcurrent:1});
 try{const r=await relay(join(dir,"relay.sock"),g.url,g.token);
 try{const p=await workerProxy(join(dir,"relay.sock"));try{assert.equal((await fetch(p.url+"/chat/completions",{method:"POST",body:"{}"})).status,429);}finally{await p.close();}}finally{await r.close();}
 }finally{await g.close();await rm(dir,{recursive:true,force:true});}
});
