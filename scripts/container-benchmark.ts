import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {pool} from "../src/kernel.ts";
import {runProcess} from "../src/runtime/process.ts";
const env={PATH:"/usr/bin:/bin"};
const inspect=await runProcess("docker",["image","inspect","--format","{{.Id}}","swarm-worker:validation"],{cwd:process.cwd(),env,timeoutMs:10000});
assert.equal(inspect.code,0);const image=inspect.output.trim();assert.match(image,/^sha256:[a-f0-9]{64}$/);
const results=[];
for(const slots of [1,2,3]){
 const durations:number[]=[];const elapsed:number[]=[];
 for(let sample=0;sample<3;sample++){
 const start=performance.now();
 await pool([0,1,2,3,4,5],slots,async()=>{const t=performance.now();const r=await runProcess("docker",["run","--rm","--pull","never","--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--pids-limit","128","--memory","256m","--cpus","1","--user","1000:1000","--entrypoint","node",image,"-e","console.log('ready')"],{cwd:process.cwd(),env,timeoutMs:30000});assert.equal(r.code,0);assert.equal(r.output.trim(),"ready");durations.push(performance.now()-t);});
 elapsed.push(performance.now()-start);
 }
 durations.sort((a,b)=>a-b);elapsed.sort((a,b)=>a-b);
 results.push({slots,containers:durations.length,medianContainerMs:Math.round((durations[8]+durations[9])/2),p95ContainerMs:Math.round(durations[Math.ceil(durations.length*.95)-1]),medianBatchMs:Math.round(elapsed[1])});
}
console.log("Container benchmark: "+JSON.stringify({kind:"warm-image-node-startup",results}));
