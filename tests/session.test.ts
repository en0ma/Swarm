import {test} from "node:test";
import assert from "node:assert/strict";
import {session} from "../src/kernel/session.ts";
const job={id:1,project:"demo",dependsOn:[],state:"ready",priority:0,prompt:"test",attempts:0};
test("session leases then publishes review state",async()=>{const events:string[]=[];await session({list:async()=>[job],transition:async(id,a,b)=>{events.push(a+":"+b);},comment:async()=>{events.push("comment");}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),worker:async()=>{events.push("worker");return {url:"https://github.com/en0ma/demo/pull/1"};}});assert.deepEqual(events,["ready:running","worker","comment","running:review"]);});
test("uncertain worker failure blocks instead of retrying",async()=>{const events:string[]=[];await session({list:async()=>[job],transition:async(id,a,b)=>{events.push(b);},comment:async()=>{}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),worker:async()=>{throw Error("failure");}});assert.deepEqual(events,["running","blocked"]);});
