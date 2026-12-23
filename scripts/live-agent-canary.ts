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
const body="<!-- swarm-task\n{\"project\":\"canary\",\"dependsOn\":[],\"priority\":100}\n-->\nCreate agent-proof.txt containing exactly swarm agent verified followed by a newline. Do not modify any other file. Use simulated inference only and publish a draft PR.";
const fingerprint=approvalFingerprint({number:4,title:"Canary: full isolated agent delivery",body,user:{login:"en0ma"}});
const list=async()=>{const j=(await q.list()).find(j=>j.id===4);assert.ok(j&&j.fingerprint===fingerprint);return [j];};
const [initial]=await list();
console.log("Canary admission: "+JSON.stringify({state:initial.state,attempts:initial.attempts,leaseUntil:initial.leaseUntil,dependsOn:initial.dependsOn,project:initial.project}));
if(initial.state==="blocked"){
 const r=await fetch("https://api.github.com/repos/en0ma/Swarm/issues/4",{headers:{authorization:"Bearer "+required("GITHUB_TOKEN"),accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Issue inspection failed "+r.status);
 const row=await r.json();
 console.log(JSON.stringify({reason:initial.admissionReason,issueState:row.state,labels:row.labels.map((l:any)=>l.name),expectedApproval:"swarm:approved:"+fingerprint.slice(0,24),actualFingerprint:approvalFingerprint(row)}));
 throw Error("Canary blocked before dispatch: "+initial.admissionReason);
}
assert.equal(initial.project,"canary");
if(initial.state==="done"){console.log("Canary already completed");process.exit(0);}
const credential=await installationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:1508872411});
try{
 const api=githubApi("en0ma/swarm-canary",credential.token);
 const identity=await api("GET","");
 assert.equal(identity.id,1508872411);assert.equal(identity.private,false);assert.equal(identity.default_branch,"main");
 const inspect=await runProcess("docker",["image","inspect","--format","{{.Id}}","swarm-worker:validation"],{cwd:process.cwd(),env:{PATH:"/usr/bin:/bin"},timeoutMs:10000});
 const image=inspect.output.trim();assert.equal(inspect.code,0);assert.match(image,/^sha256:[a-f0-9]{64}$/);
 let calls=0;
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"fake",model:"swarm",maxRequests:2,maxTokens:16384,maxConcurrent:1},async(_url,init)=>{
 const input=JSON.parse(String(init?.body));calls++;
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:"agent-proof.txt",content:"swarm agent verified\n"})}}]}:{role:"assistant",content:"Completed."};
 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 return new Response("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
 });
 try{
 await session({...q,list},{maxAgents:1,deadline:Date.now()+120000,projects:new Set(["canary"]),recover:()=>observeInterrupted(api,"en0ma",4,"main"),worker:j=>worker(j,{repository:"en0ma/swarm-canary",branch:"main",verify:[["node","-e","if(require('fs').readFileSync('agent-proof.txt','utf8')!=='swarm agent verified\\n')process.exit(1)"]]},{
 checkout:workspace,agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,timeoutMs:60000}),verify:(checkout,commands)=>verify(checkout,commands,image),
 api:async(method,path,body)=>{
 if(method==="POST"&&path==="/git/trees"){assert.deepEqual((body as any).tree,[{path:"agent-proof.txt",mode:"100644",type:"blob",content:"swarm agent verified\n"}]);assert.equal(calls,2);}
 return api(method,path,body);
 }
 })});
 const [final]=await list();assert.ok(["review","done"].includes(final.state),"Unexpected final state: "+final.state+"; model calls: "+calls);
 console.log("Live isolated agent canary: "+final.state);
 }finally{await g.close();}
}finally{
 const r=await fetch("https://api.github.com/installation/token",{method:"DELETE",headers:{authorization:"Bearer "+credential.token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 assert.equal(r.status,204);
}
