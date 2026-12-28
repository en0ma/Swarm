import {gateway} from "../src/runtime/gateway.ts";
import {containerAgent} from "../src/runtime/container-agent.ts";
import {verify} from "../src/runtime/verify.ts";
import {worker} from "../src/runtime/worker.ts";
import {workspace} from "../src/runtime/workspace.ts";
import {session} from "../src/kernel/session.ts";
import {queue} from "../src/github/queue.ts";
import {approvalFingerprint} from "../src/github/approval.ts";
import {installationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import {runProcess} from "../src/runtime/process.ts";
import assert from "node:assert/strict";
function required(n:string){const v=process.env[n];if(!v)throw Error("Missing "+n);return v;}
assert.equal(required("GITHUB_REPOSITORY"),"en0ma/Swarm");
const q=queue("en0ma/Swarm",required("GITHUB_TOKEN"),new Set(["en0ma"]));
const ids=[5,6,7];
const expected=new Map(ids.map(id=>{const i=id-4;const title="Batch canary "+i+": isolated delivery";const body='<!-- swarm-task\n{"project":"canary","dependsOn":[],"priority":100}\n-->\nCreate batch-proof-'+i+'.txt containing exactly swarm batch '+i+' followed by a newline. Modify no other files. Simulated inference only; draft PR.';return [id,approvalFingerprint({number:id,title,body,user:{login:"en0ma"}})];}));
const list=async()=>{const jobs=(await q.list()).filter(j=>ids.includes(j.id));assert.equal(jobs.length,3);for(const j of jobs){assert.equal(j.fingerprint,expected.get(j.id));assert.equal(j.project,"canary");assert.ok(["ready","running","review","done"].includes(j.state));}return jobs;};
const initial=await list();
if(initial.every(j=>["review","done"].includes(j.state))){console.log("Batch already delivered");process.exit(0);}
const credential=await installationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:1508872411});
try{
 const api=githubApi("en0ma/swarm-canary",credential.token);
 const identity=await api("GET","");
 assert.equal(identity.id,1508872411);assert.equal(identity.private,false);assert.equal(identity.default_branch,"main");
 const inspect=await runProcess("docker",["image","inspect","--format","{{.Id}}","swarm-worker:validation"],{cwd:process.cwd(),env:{PATH:"/usr/bin:/bin"},timeoutMs:10000});
 const image=inspect.output.trim();assert.equal(inspect.code,0);assert.match(image,/^sha256:[a-f0-9]{64}$/);
 const counts=new Map<number,number>();
 let active=0,peak=0;
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"fake",model:"swarm",maxRequests:6,maxTokens:49152,maxConcurrent:3},async(_url,init)=>{
 const input=JSON.parse(String(init?.body));const i=Number(JSON.stringify(input.messages).match(/batch-proof-([123])\.txt/)?.[1]);assert.ok(i);
 const calls=(counts.get(i)??0)+1;counts.set(i,calls);
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:"batch-proof-"+i+".txt",content:"swarm batch "+i+"\n"})}}]}:{role:"assistant",content:"Completed."};
 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+i+"-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 return new Response("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
 });
 try{
 await session({...q,list},{maxAgents:3,deadline:Date.now()+180000,projects:new Set(["canary"]),recover:j=>observeInterrupted(api,"en0ma",j.id,"main"),worker:async j=>{
 const i=j.id-4,path="batch-proof-"+i+".txt",content="swarm batch "+i+"\n";
 active++;peak=Math.max(peak,active);
 try{return await worker(j,{repository:"en0ma/swarm-canary",branch:"main",verify:[["node","-e","if(require('fs').readFileSync("+JSON.stringify(path)+",'utf8')!=="+JSON.stringify(content)+")process.exit(1)"]]},{
 checkout:workspace,agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,timeoutMs:60000}),verify:(checkout,commands)=>verify(checkout,commands,image),
 api:async(method,p,body)=>{if(method==="POST"&&p==="/git/trees"){assert.deepEqual((body as any).tree,[{path,mode:"100644",type:"blob",content}]);assert.equal(counts.get(i),2);}return api(method,p,body);}
 });}finally{active--;}
 }});
 const final=await list();assert.ok(final.every(j=>["review","done"].includes(j.state)));
 if(initial.every(j=>j.state==="ready")){assert.equal(peak,3);assert.equal(g.usage().requests,6);}
 console.log("Batch delivery: "+JSON.stringify({peak,requests:g.usage().requests,states:final.map(j=>({id:j.id,state:j.state}))}));
 }finally{await g.close();}
}finally{
 const r=await fetch("https://api.github.com/installation/token",{method:"DELETE",headers:{authorization:"Bearer "+credential.token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 assert.equal(r.status,204);
}
