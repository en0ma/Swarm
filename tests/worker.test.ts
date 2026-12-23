import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {worker,type WorkerDependencies} from "../src/runtime/worker.ts";
const job={id:1,project:"demo",state:"ready",priority:0,dependsOn:[],prompt:"change",attempts:0};
const project={repository:"en0ma/demo",branch:"main",verify:[["test"]]};
const sha="a".repeat(40);
async function fixture(){
 const root=await mkdtemp(join(tmpdir(),"swarm-worker-"));await writeFile(join(root,"a.txt"),"old");
 let cleaned=false;const calls:string[]=[];
 const deps:WorkerDependencies={checkout:async()=>({root,checkout:root,home:root,baseSha:sha,cleanup:async()=>{cleaned=true;await rm(root,{recursive:true,force:true});}}),agent:async()=>{await writeFile(join(root,"a.txt"),"new");},verify:async()=>true,api:async(method,path)=>{calls.push(method+" "+path);if(path.startsWith("/git/ref/heads"))return {object:{sha,url:"https://api.github.com/repos/en0ma/demo/git/commits/"+sha}};if(path.startsWith("/pulls?"))return [];if(method==="GET")return {tree:{sha}};if(path==="/pulls")return {html_url:"https://github.com/en0ma/demo/pull/1",number:1};return {sha};}};
 return {deps,calls,cleaned:()=>cleaned};
}
test("worker integrates checkout, changes, verification and draft publisher",async()=>{const f=await fixture();const result=await worker(job,project,f.deps);assert.equal(result.number,1);assert.ok(f.cleaned());assert.ok(f.calls.includes("POST /pulls"));});
test("failed verification prevents any publishing",async()=>{const f=await fixture();f.deps.verify=async()=>false;await assert.rejects(worker(job,project,f.deps),/Verification failed/);assert.equal(f.calls.length,0);assert.ok(f.cleaned());});
