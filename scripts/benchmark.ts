import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {pool} from "../src/kernel.ts";
const samples=5, jobs=12, delayMs=40;
const results=[];
for(const slots of [1,2,3]){
 const durations:number[]=[];let peak=0;
 for(let sample=0;sample<samples;sample++){
 let active=0,completed=0;const start=performance.now();
 await pool(Array.from({length:jobs},(_,i)=>i),slots,async()=>{active++;peak=Math.max(peak,active);try{await new Promise(r=>setTimeout(r,delayMs));completed++;}finally{active--;}});
 durations.push(performance.now()-start);assert.equal(completed,jobs);assert.equal(active,0);
 }
 assert.equal(peak,slots);
 durations.sort((a,b)=>a-b);results.push({slots,peak,jobs,samples,medianMs:Math.round(durations[2]),minMs:Math.round(durations[0]),maxMs:Math.round(durations[4])});
}
console.log("Scheduler benchmark: "+JSON.stringify({kind:"synthetic-delay",delayMs,results,speedup:results.map(r=>Number((results[0].medianMs/r.medianMs).toFixed(2)))}));
