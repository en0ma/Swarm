import {test} from "node:test";
import assert from "node:assert/strict";
import {beam} from "../src/inference/beam.ts";
test("Beam managed endpoint checks configured model without provisioning",async()=>{
 const calls:string[]=[];
 const p=beam({endpoint:"https://demo.app.beam.cloud/v1",token:"fake",model:"coding"},async(input,init)=>{
 calls.push(String(input));assert.equal(new Headers(init?.headers).get("authorization"),"Bearer fake");
 return Response.json({data:[{id:"coding"}]});
 });
 const signal=AbortSignal.timeout(1000);
 const resource=await p.provision("session",signal);
 assert.equal(await p.ready(resource,signal),true);
 await p.destroy("session");
 assert.deepEqual(calls,["https://demo.app.beam.cloud/v1/models"]);
});
test("Beam rejects unrelated hosts and missing models",async()=>{
 assert.throws(()=>beam({endpoint:"https://app.beam.cloud.example.com/v1",token:"fake",model:"coding"}));
 const p=beam({endpoint:"https://demo.app.beam.cloud/v1",token:"fake",model:"coding"},async()=>Response.json({data:[{id:"other"}]}));
 const signal=AbortSignal.timeout(1000);
 assert.equal(await p.ready(await p.provision("session",signal),signal),false);
});
