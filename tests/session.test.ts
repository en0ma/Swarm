import {test} from "node:test";
import assert from "node:assert/strict";
import {session} from "../src/kernel/session.ts";
const job={id:1,project:"demo",dependsOn:[],state:"ready",priority:0,prompt:"test",attempts:0};
test("session leases then publishes review state",async()=>{const events:string[]=[];await session({list:async()=>[job],transition:async(id,a,b)=>{events.push(a+":"+b);},comment:async()=>{events.push("comment");}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),worker:async()=>{events.push("worker");return {url:"https://github.com/en0ma/demo/pull/1"};}});assert.deepEqual(events,["ready:running","worker","comment","running:review"]);});
test("uncertain worker failure blocks instead of retrying",async()=>{const events:string[]=[];await session({list:async()=>[job],transition:async(id,a,b)=>{events.push(b);},comment:async()=>{}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),worker:async()=>{throw Error("failure");}});assert.deepEqual(events,["running","blocked"]);});

test("merged recovery releases dependent task before dispatch",async()=>{
 const jobs=[{...job,state:"review"},{...job,id:2,dependsOn:[1]}];
 const events:string[]=[];
 await session({list:async()=>jobs.map(j=>({...j})),transition:async(id,a,b)=>{const j=jobs.find(j=>j.id===id)!;assert.equal(j.state,a);j.state=b;events.push(id+":"+b);},comment:async()=>{}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),recover:async()=>({state:"done",url:"https://github.com/en0ma/demo/pull/1"}),worker:async j=>{assert.equal(j.id,2);return {url:"https://github.com/en0ma/demo/pull/2"};}});
 assert.deepEqual(events,["1:done","2:running","2:review"]);
});
test("recovery outage prevents new agent execution",async()=>{
 await assert.rejects(session({list:async()=>[{...job,state:"running"},{...job,id:2}],transition:async()=>{assert.fail("unexpected transition");},comment:async()=>{}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),recover:async()=>{throw Error("outage");},worker:async()=>{assert.fail("unexpected worker");}}),/outage/);
});
