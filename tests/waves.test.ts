import {test} from "node:test";
import assert from "node:assert/strict";
import {dispatchWaves} from "../src/kernel/dispatch.ts";
import type {Task} from "../src/kernel.ts";
const task=(id:number,dependsOn:number[]=[],project="a"):Task=>({id,dependsOn,project,state:"ready",priority:1});
test("waves run independent projects concurrently then release completed dependencies",async()=>{
 const jobs=[task(1),task(2,[],"b"),task(3,[1,2],"b")];
 let active=0,peak=0;const completed:number[]=[];
 await dispatchWaves({list:async()=>jobs,maxAgents:2,deadline:Date.now()+10000,run:async t=>{
 active++;peak=Math.max(peak,active);
 if(t.id===3)assert.deepEqual([...completed].sort(),[1,2]);
 await new Promise(r=>setTimeout(r,10));t.state="done";completed.push(t.id);active--;
 }});
 assert.equal(peak,2);assert.equal(completed[2],3);
});
test("review does not release dependencies and unchanged tasks are not retried",async()=>{
 const jobs=[task(1),task(2,[1]),task(3)];const ran:number[]=[];
 await dispatchWaves({list:async()=>jobs,maxAgents:2,deadline:Date.now()+10000,run:async t=>{ran.push(t.id);if(t.id===1)t.state="review";}});
 assert.deepEqual(ran.sort(),[1,3]);
});
test("wave failure drains active workers and prevents further admissions",async()=>{
 const jobs=[task(1),task(2),task(3)];const ran:number[]=[];let drained=false;
 await assert.rejects(dispatchWaves({list:async()=>jobs,maxAgents:2,deadline:Date.now()+10000,run:async t=>{
 ran.push(t.id);if(t.id===1)throw Error("uncertain");await new Promise(r=>setTimeout(r,10));drained=true;
 }}),/Wave failed/);
 assert.ok(drained);assert.deepEqual(ran,[1,2]);
});
