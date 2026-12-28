import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import type {Api} from "../src/publisher/github.ts";
const results=[];
for(const scenario of ["merged","open","closed","branch-only","missing","outage"]){
 const durations:number[]=[];let calls=0;
 for(let i=0;i<5;i++){
 const api:Api=async(_method,path)=>{calls++;await new Promise(r=>setTimeout(r,40));if(scenario==="outage")throw Object.assign(Error("unavailable"),{status:503});if(path.startsWith("/pulls"))return ["merged","open","closed"].includes(scenario)?[{state:scenario==="open"?"open":"closed",merged_at:scenario==="merged"?"2026-01-01":null,html_url:"https://github.com/example/repo/pull/1"}]:[];if(scenario==="missing")throw Object.assign(Error("missing"),{status:404});return {object:{sha:"example"}};};
 const start=performance.now();
 if(scenario==="outage")await assert.rejects(observeInterrupted(api,"example",1,"main"),/unavailable/);
 else assert.equal((await observeInterrupted(api,"example",1,"main")).state,scenario==="merged"?"done":scenario==="open"?"review":"blocked");
 durations.push(performance.now()-start);
 }
 durations.sort((a,b)=>a-b);assert.equal(calls,["branch-only","missing"].includes(scenario)?10:5);
 results.push({scenario,samples:5,apiCallsPerTask:calls/5,medianMs:Math.round(durations[2])});
}
console.log("Recovery benchmark: "+JSON.stringify({simulatedApiDelayMs:40,results}));
