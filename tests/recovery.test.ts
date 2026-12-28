import {test} from "node:test";
import assert from "node:assert/strict";
import {reconcile} from "../src/kernel/reconcile.ts";
import {dispatch} from "../src/kernel/dispatch.ts";
const base={issue:1,state:"running",branch:false,pr:"none" as const,leaseExpiresAt:1,attempts:1};
test("expired lease retries but existing branch blocks",()=>{assert.equal(reconcile(base,2,3),"ready");assert.equal(reconcile({...base,branch:true},2,3),"blocked");assert.equal(reconcile({...base,attempts:3},2,3),"failed");});
test("merged PR completes task",()=>assert.equal(reconcile({...base,pr:"merged"},2,3),"done"));
test("dispatch isolates worker failure",async()=>{const seen:number[]=[],failed:number[]=[];await dispatch([1,2].map(id=>({id,state:"ready",project:"demo",priority:0,dependsOn:[]})),{maxAgents:1,deadline:10,now:()=>0,run:async t=>{seen.push(t.id);if(t.id===1)throw Error("test");},onFailure:async t=>{failed.push(t.id);}});assert.deepEqual(seen,[1,2]);assert.deepEqual(failed,[1]);});
