import {test} from "node:test";
import assert from "node:assert/strict";
import {ready,assertAcyclic,pool,type Task} from "../src/kernel.ts";
const task=(id:number,state:string,dependsOn:number[]=[]):Task=>({id,state,dependsOn,project:"demo",priority:0});
test("dependencies must be accepted",()=>assert.deepEqual(ready([task(1,"done"),task(2,"ready",[1]),task(3,"ready",[4])]).map(t=>t.id),[2]));
test("cycles rejected",()=>assert.throws(()=>assertAcyclic([task(1,"ready",[2]),task(2,"ready",[1])])));
test("pool bounds concurrency",async()=>{let active=0,peak=0;await pool([1,2,3,4],2,async()=>{active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,5));active--;});assert.equal(peak,2);});
