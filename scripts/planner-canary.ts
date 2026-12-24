import assert from "node:assert/strict";
import {propose} from "../src/planner/model.ts";
import {publishPlan} from "../src/planner/github.ts";
assert.equal(process.env.GITHUB_REPOSITORY,"en0ma/Swarm");
assert.equal(process.env.SWARM_PLANNER_CANARY,"yes");
const token=process.env.GITHUB_TOKEN;if(!token)throw Error("Missing token");
const registered=new Set(["canary"]);
const goal="Build a minimal greeting module with a test";
const plan=await propose(goal,"canary",registered,async()=>JSON.stringify({project:"canary",goal,tasks:[{key:"module",title:"Planner canary: greeting module",prompt:"Create greeting.js exporting a function returning hello swarm.",dependsOn:[],priority:50},{key:"test",title:"Planner canary: greeting test",prompt:"Add a Node test for the greeting module.",dependsOn:["module"],priority:50}]}));
const opts={repository:"en0ma/Swarm",token,author:"github-actions[bot]",registered};
const first=await publishPlan(plan,opts);
const second=await publishPlan(plan,opts);
assert.deepEqual(first,second);
assert.equal(first.issued.size,2);
console.log("Planner canary: "+JSON.stringify({digest:first.digest,issues:[...first.issued]}));

assert.deepEqual([...first.issued],[["module",11],["test",12]]);
const fresh={...plan,goal:"Journal acceptance: greeting module and test",tasks:plan.tasks.map(t=>({...t,title:"Journal acceptance: "+t.key}))};
const a=await publishPlan(fresh,opts);const b=await publishPlan(fresh,opts);assert.deepEqual(a,b);assert.equal(a.issued.size,2);assert.ok([...a.issued.values()].every(n=>n>14));console.log("Journal acceptance: "+JSON.stringify({issues:[...a.issued]}));
