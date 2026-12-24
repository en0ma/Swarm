import {test} from "node:test";
import assert from "node:assert/strict";
import {expiredResources} from "../src/inference/orphans.ts";
const now=Date.parse("2026-01-01T01:00:00Z");
const opts={namespace:"demo",now,maxAgeMs:1800000,activeSessions:new Set(["active"])};
const old="2026-01-01T00:00:00Z";
test("only expired inactive namespace resources qualify",()=>{
 const resources=[{id:"1",name:"swarm-demo-old",createdAt:old},{id:"2",name:"swarm-demo-active",createdAt:old},{id:"3",name:"swarm-other-old",createdAt:old},{id:"4",name:"swarm-demo-new",createdAt:"2026-01-01T00:59:00Z"}];
 assert.deepEqual(expiredResources(resources,opts).map(r=>r.id),["1"]);
});
test("uncertain owned resource age prevents cleanup",()=>{
 assert.throws(()=>expiredResources([{id:"1",name:"swarm-demo-old",createdAt:"unknown"}],opts),/Uncertain/);
});
