import {gateway} from "../src/runtime/gateway.ts";
import {containerAgent} from "../src/runtime/container-agent.ts";
import {verify} from "../src/runtime/verify.ts";
import {worker} from "../src/runtime/worker.ts";
import {workspace} from "../src/runtime/workspace.ts";
import {session} from "../src/kernel/session.ts";
import {queue} from "../src/github/queue.ts";
import {approvalFingerprint} from "../src/github/approval.ts";
import {withInstallationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import {runProcess} from "../src/runtime/process.ts";
import assert from "node:assert/strict";
function required(n:string){const v=process.env[n];if(!v)throw Error("Missing "+n);return v;}
assert.equal(required("GITHUB_REPOSITORY"),"en0ma/Swarm");
const q=queue("en0ma/Swarm",required("GITHUB_TOKEN"),new Set(["github-actions[bot]"]));
const ids=[15,16];
const specs=new Map([[15,{project:"canary",repository:"en0ma/swarm-canary",repositoryId:1508872411,path:"greeting.js",content:"exports.greet = () => 'hello swarm';\n"}],[16,{project:"canary",repository:"en0ma/swarm-canary",repositoryId:1508872411,path:"greeting.test.js",content:"const {test}=require('node:test');\nconst assert=require('node:assert/strict');\ntest('greeting',()=>assert.equal(require('./greeting.js').greet(),'hello swarm'));\n"}]]);
const scoped=<T>(id:number,run:(api:ReturnType<typeof githubApi>)=>Promise<T>)=>{const p=specs.get(id)!;return withInstallationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:p.repositoryId},async token=>{const api=githubApi(p.repository,token);const identity=await api("GET","");assert.equal(identity.id,p.repositoryId);assert.equal(identity.private,false);return run(api);});};
const expected=new Map(ids.map(id=>{const key=id===15?"module":"test";const title="Journal acceptance: "+key;const body='<!-- swarm-task\n'+JSON.stringify({project:"canary",dependsOn:id===16?[15]:[],priority:50})+'\n-->\n'+(id===15?"Create greeting.js exporting a function returning hello swarm.":"Add a Node test for the greeting module.")+'\n<!-- swarm-plan:38951ede2f7e74bd91679f001622832c2fce9899d4f825fc06231eba936c5722:'+key+' -->';return [id,approvalFingerprint({number:id,title,body,user:{login:"github-actions[bot]"}})];}));
const list=async()=>{const jobs=(await q.list()).filter(j=>ids.includes(j.id));assert.equal(jobs.length,2);for(const j of jobs){assert.equal(j.fingerprint,expected.get(j.id));assert.equal(j.project,specs.get(j.id)!.project);assert.ok(["ready","running","review","done"].includes(j.state));}return jobs;};
const initial=await list();
if(initial.find(j=>j.id===16)?.state==="review"||initial.find(j=>j.id===16)?.state==="done"){console.log("Batch already delivered");process.exit(0);}
const inspect=await runProcess("docker",["image","inspect","--format","{{.Id}}","swarm-worker:validation"],{cwd:process.cwd(),env:{PATH:"/usr/bin:/bin"},timeoutMs:10000});
 const image=inspect.output.trim();assert.equal(inspect.code,0);assert.match(image,/^sha256:[a-f0-9]{64}$/);
 const counts=new Map<number,number>();
 let active=0,peak=0;
 const g=await gateway({endpoint:"https://example.invalid/v1",key:"fake",model:"swarm",maxRequests:2,maxTokens:16384,maxConcurrent:1},async(_url,init)=>{
 const input=JSON.parse(String(init?.body));const i=initial.find(j=>j.state==="ready"&&(j.id===15||initial.find(t=>t.id===15)?.state==="done"))?.id;assert.ok(i);const p=specs.get(i)!;
 const calls=(counts.get(i)??0)+1;counts.set(i,calls);
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:p.path,content:p.content})}}]}:{role:"assistant",content:"Completed."};
 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+i+"-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 return new Response("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
 });
 try{
 await session({...q,list},{maxAgents:2,projectLimits:new Map([["canary",1],["canary-2",1]]),deadline:Date.now()+180000,projects:new Set(["canary","canary-2"]),recover:j=>scoped(j.id,api=>observeInterrupted(api,"en0ma",j.id,"main")),worker:async j=>scoped(j.id,async api=>{
 if(j.id===16)assert.equal((await list()).find(t=>t.id===15)?.state,"done");
 const i=j.id,p=specs.get(i)!,{path,content}=p;
 active++;peak=Math.max(peak,active);
 try{return await worker(j,{repository:p.repository,branch:"main",verify:j.id===16?[["node","--test","greeting.test.js"]]:[["node","-e","if(require('./greeting.js').greet()!=='hello swarm')process.exit(1)"]]},{
 checkout:workspace,agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,timeoutMs:60000}),verify:(checkout,commands)=>verify(checkout,commands,image),
 api:async(method,p,body)=>{if(method==="POST"&&p==="/git/trees"){assert.deepEqual((body as any).tree,[{path,mode:"100644",type:"blob",content}]);assert.equal(counts.get(i),2);}return api(method,p,body);}
 });}finally{active--;}
 })});
 const final=await list();assert.ok(final.find(j=>j.id===15)?.state==="review"||final.find(j=>j.id===15)?.state==="done");console.log("Application delivery: "+JSON.stringify({peak,requests:g.usage().requests,states:final.map(j=>({id:j.id,state:j.state}))}));
 }finally{await g.close();}
