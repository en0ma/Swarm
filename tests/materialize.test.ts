import {test} from "node:test";
import assert from "node:assert/strict";
import {materialize,type PlannedIssue} from "../src/planner/materialize.ts";
test("materialization resumes after lost create response without duplicates",async()=>{
 const rows:PlannedIssue[]=[];let fail=true;
 const p={project:"demo",goal:"app",tasks:[{key:"a",title:"A",prompt:"A",dependsOn:[],priority:50},{key:"b",title:"B",prompt:"B",dependsOn:["a"],priority:50}]};
 const opts={registered:new Set(["demo"]),author:"owner",list:async()=>rows,create:async(title:string,body:string)=>{const row={number:rows.length+1,title,body,author:"owner"};rows.push(row);if(fail){fail=false;throw Error("lost response");}return row;}};
 await assert.rejects(materialize(p,opts));const r=await materialize(p,opts);assert.equal(rows.length,2);assert.equal(r.issued.get("b"),2);assert.match(rows[1].body,/"dependsOn":\[1\]/);await materialize(p,opts);assert.equal(rows.length,2);
});
