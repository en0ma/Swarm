import {gateway} from "../src/runtime/gateway.ts";
import {containerAgent} from "../src/runtime/container-agent.ts";
import {verify} from "../src/runtime/verify.ts";
import {worker} from "../src/runtime/worker.ts";
import {session} from "../src/kernel/session.ts";
import {runProcess} from "../src/runtime/process.ts";
import {mkdtemp,mkdir,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
const inspect=await runProcess("docker",["image","inspect","--format","{{.Id}}","swarm-worker:validation"],{cwd:process.cwd(),env:{PATH:"/usr/bin:/bin"},timeoutMs:10000});
const image=inspect.output.trim();
assert.equal(inspect.code,0);assert.match(image,/^sha256:[a-f0-9]{64}$/);
let calls=0;
const g=await gateway({endpoint:"https://example.invalid/v1",key:"fake",model:"swarm",maxRequests:2,maxTokens:16384,maxConcurrent:1},async(_url,init)=>{
 const input=JSON.parse(String(init?.body));calls++;
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:"hello.txt",content:"hello swarm\n"})}}]}:{role:"assistant",content:"Completed."};
 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 return new Response("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
});
const base="a".repeat(40),url="https://github.com/example/canary/pull/1";
const events:string[]=[];
const job={id:42,project:"canary",dependsOn:[],priority:1,state:"ready",attempts:0,prompt:"Create hello.txt containing hello swarm followed by newline"};
try{
 await session({list:async()=>[job],transition:async(_id,from,to)=>{events.push(from+":"+to);job.state=to;},comment:async(_id,body)=>{assert.ok(body.includes(url));events.push("comment");}},{maxAgents:1,deadline:Date.now()+120000,projects:new Set(["canary"]),worker:j=>worker(j,{repository:"example/canary",branch:"main",verify:[["node","-e","if(require('fs').readFileSync('hello.txt','utf8')!=='hello swarm\\n')process.exit(1)"]]},{
 checkout:async()=>{const root=await mkdtemp(join(tmpdir(),"swarm-pipeline-"));const checkout=join(root,"checkout"),home=join(root,"home");await mkdir(checkout);await mkdir(home);await writeFile(join(checkout,"README.md"),"canary\n");return {root,checkout,home,baseSha:base,cleanup:async()=>{await rm(root,{recursive:true,force:true});events.push("cleanup");}};},
 agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,timeoutMs:60000}),
 verify:(checkout,commands)=>verify(checkout,commands,image),
 api:async(method,path,body)=>{
 if(path.startsWith("/git/ref/heads/"))return {object:{sha:base,url:"https://api.github.com/repos/example/canary/git/commits/"+base}};
 if(path.startsWith("/pulls?"))return [];
 if(method==="GET"&&path.startsWith("/git/commits/"))return {tree:{sha:base}};
 if(path==="/git/trees"){assert.deepEqual((body as any).tree,[{path:"hello.txt",mode:"100644",type:"blob",content:"hello swarm\n"}]);events.push("tree");return {sha:base};}
 if(path==="/git/commits"||path==="/git/refs")return {sha:base};
 if(path==="/pulls"){assert.equal((body as any).draft,true);events.push("draft");return {html_url:url,number:1};}
 throw Error("Unexpected API call");
 }
 })});
 assert.deepEqual(events,["ready:running","tree","draft","cleanup","comment","running:review"]);
 assert.equal(calls,2);
 console.log("Full isolated agent pipeline passed with simulated inference and publisher");
}finally{await g.close();}
