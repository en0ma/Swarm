import {test} from "node:test";
import assert from "node:assert/strict";
import {runProcess} from "../src/runtime/process.ts";
const opts={cwd:process.cwd(),env:{PATH:process.env.PATH??"/usr/bin:/bin"},timeoutMs:10000};
test("pre-aborted process is rejected before spawn",async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(runProcess("/nonexistent",[],{...opts,signal:c.signal}),{name:"AbortError"});
});
test("running process is cancelled",async()=>{
 const c=new AbortController();
 const p=runProcess(process.execPath,["-e","setInterval(()=>{},1000)"],{...opts,signal:c.signal});
 const timer=setTimeout(()=>c.abort(),100);
 try{await assert.rejects(p,/Process aborted/);}finally{clearTimeout(timer);}
});
