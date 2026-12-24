import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {session} from "../src/kernel/session.ts";
import {worker} from "../src/runtime/worker.ts";
import type {Job} from "../src/github/queue.ts";
test("issue to draft PR pipeline preserves ordering and cleans workspace",async()=>{
 const job:Job={id:42,project:"demo",dependsOn:[],state:"ready",priority:0,prompt:"update greeting",attempts:0};
 const root=await mkdtemp(join(tmpdir(),"swarm-pipeline-"));
 const sha="a".repeat(40),events:string[]=[];
 try{
 await writeFile(join(root,"hello.txt"),"old");
 await session({list:async()=>[job],transition:async(_,a,b)=>{events.push(a+":"+b);},comment:async(_,body)=>{assert.match(body,/pull\/7/);events.push("comment");}},{maxAgents:1,deadline:Date.now()+10000,projects:new Set(["demo"]),worker:j=>worker(j,{repository:"en0ma/demo",branch:"main",verify:[["test"]]},{checkout:async()=>({root,checkout:root,home:root,baseSha:sha,cleanup:async()=>{events.push("cleanup");await rm(root,{recursive:true,force:true});}}),agent:async()=>{events.push("agent");await writeFile(join(root,"hello.txt"),"new");},verify:async()=>{events.push("verify");return true;},api:async(method,path,body)=>{
 if(path.startsWith("/git/ref/heads"))return {object:{sha,url:"https://api.github.com/repos/en0ma/demo/git/commits/"+sha}};
 if(path.startsWith("/pulls?"))return [];
 if(method==="GET")return {tree:{sha}};
 if(path==="/git/trees"){assert.deepEqual((body as any).tree,[{path:"hello.txt",mode:"100644",type:"blob",content:"new"}]);events.push("tree");}
 if(path==="/pulls"){assert.equal((body as any).draft,true);events.push("draft");return {html_url:"https://github.com/en0ma/demo/pull/7",number:7};}
 return {sha};
 }})});
 assert.deepEqual(events,["ready:running","agent","verify","tree","draft","cleanup","comment","running:review"]);
 }finally{await rm(root,{recursive:true,force:true});}
});
