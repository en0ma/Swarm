import {test} from "node:test";
import assert from "node:assert/strict";
import {withInference} from "../src/inference/lifecycle.ts";
import {budgetWindow} from "../src/inference/budget.ts";
const opts={sessionId:"test",startupMs:1000,runtimeMs:1000};
test("remote resource destroyed after successful execution",async()=>{
 const events:string[]=[];
 const result=await withInference({provision:async()=>{events.push("provision");return {id:"1",endpoint:"https://example.invalid/v1"};},ready:async()=>true,destroy:async id=>{events.push("destroy:"+id);}},opts,async()=>42);
 assert.equal(result,42);assert.deepEqual(events,["provision","destroy:test"]);
});
test("lost provisioning response still triggers cleanup",async()=>{
 let cleaned=false;
 await assert.rejects(withInference({provision:async()=>{throw Error("lost response");},ready:async()=>false,destroy:async()=>{cleaned=true;}},opts,async()=>assert.fail()),/lost response/);
 assert.equal(cleaned,true);
});
test("budget reserves startup and cleanup before runtime",()=>{
 const result=budgetWindow({budgetUsd:1,hourlyUsd:2,startupMs:300000,cleanupMs:300000,maxRuntimeMs:3600000});
 assert.equal(result.runtimeMs,1200000);assert.equal(result.estimatedMaximumUsd,1);
 assert.throws(()=>budgetWindow({budgetUsd:0.1,hourlyUsd:2,startupMs:300000,cleanupMs:300000,maxRuntimeMs:3600000}));
});
