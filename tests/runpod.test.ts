import {test} from "node:test";
import assert from "node:assert/strict";
import {runpod} from "../src/inference/runpod.ts";
test("RunPod creates one GPU and deletes only matching session resources",async()=>{
 const pods=[{id:"other",name:"unrelated"}];
 const calls:string[]=[];
 const request:typeof fetch=async(input,init)=>{
 const url=String(input),method=init?.method??"GET";
 calls.push(method+" "+url);
 if(url.endsWith("/models"))return Response.json({data:[{id:"model"}]});
 if(method==="POST"){
 const body=JSON.parse(String(init?.body));
 assert.equal(body.gpu.count,1);assert.equal(body.name,"swarm-demo-session");
 pods.push({id:"abc123",name:body.name});return Response.json({id:"abc123"});
 }
 if(method==="DELETE"){
 assert.ok(url.endsWith("/abc123"));pods.splice(1,1);return new Response(null,{status:204});
 }
 return Response.json(pods);
 };
 const provider=runpod({apiKey:"fake",image:"image@sha256:"+"a".repeat(64),gpuId:"test",inferenceKey:"fake",namespace:"demo"},request);
 const signal=AbortSignal.timeout(1000);
 const resource=await provider.provision("session",signal);
 assert.equal(await provider.ready(resource,signal),true);
 await assert.rejects(provider.provision("session",signal),/Existing session/);
 await provider.destroy("session");
 assert.deepEqual(pods,[{id:"other",name:"unrelated"}]);
 assert.equal(calls.filter(c=>c.startsWith("POST")).length,1);
});
