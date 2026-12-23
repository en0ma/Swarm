import {test} from "node:test";
import assert from "node:assert/strict";
import {runProcess} from "../src/runtime/process.ts";
import {gateway} from "../src/runtime/gateway.ts";
test("process captures exit and output",async()=>{const r=await runProcess(process.execPath,["-e","console.log('ok')"],{cwd:process.cwd(),env:{},timeoutMs:5000});assert.equal(r.code,0);assert.equal(r.output.trim(),"ok");});
test("process timeout",async()=>{await assert.rejects(runProcess(process.execPath,["-e","setTimeout(()=>{},10000)"],{cwd:process.cwd(),env:{},timeoutMs:50}),/timeout/);});
test("gateway denies unauthorized and over-budget requests",async()=>{const g=await gateway({endpoint:"https://example.invalid/v1",key:"secret",model:"test",maxRequests:0,maxTokens:0,maxConcurrent:1});try{assert.equal((await fetch(g.url+"/chat/completions",{method:"POST"})).status,401);assert.equal((await fetch(g.url+"/chat/completions",{method:"POST",headers:{authorization:"Bearer "+g.token},body:"{}"})).status,429);}finally{await g.close();}});
