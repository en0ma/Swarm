import {randomUUID} from "node:crypto";
import {assertPaidProviderReady} from "../inference/release-gate.ts";
import {beam} from "../inference/beam.ts";
import {withInference} from "../inference/lifecycle.ts";
import {budgetWindow} from "../inference/budget.ts";
import {projects} from "../projects.ts";
import {queue} from "../github/queue.ts";
import {observeInterrupted} from "../kernel/recover-session.ts";
import {session} from "../kernel/session.ts";
import {gateway} from "./gateway.ts";
import {workspace} from "./workspace.ts";
import {containerAgent} from "./container-agent.ts";
import {semaphore} from "./semaphore.ts";
import {verify} from "./verify.ts";
import {worker} from "./worker.ts";
import {withInstallationToken} from "../github/app.ts";
import {githubApi} from "../publisher/github.ts";
function required(name:string){const v=process.env[name];if(!v)throw Error("Missing "+name);return v;}
if(process.env.SWARM_ENABLE_LIVE!=="yes")throw Error("Live execution disabled");
assertPaidProviderReady(required("SWARM_PROVIDER"));
const registry=await projects("projects");
if(!registry.size)throw Error("No registered projects");
const image=required("SWARM_WORKER_IMAGE");
if(!/@sha256:[a-f0-9]{64}$/.test(image))throw Error("Pinned image required");
const authors=new Set(required("SWARM_TRUSTED_AUTHORS").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean));
if(!authors.size||[...authors].some(s=>!/^[a-z0-9][a-z0-9-]{0,38}$/.test(s)))throw Error("Invalid trusted author allowlist");
const q=queue(required("GITHUB_REPOSITORY"),required("SWARM_QUEUE_TOKEN"),authors);
const appId=required("SWARM_APP_ID"),privateKey=required("SWARM_APP_KEY"),installationId=Number(required("SWARM_INSTALLATION_ID"));
const endpoint=required("SWARM_INFERENCE_ENDPOINT"),key=required("SWARM_INFERENCE_KEY"),model=required("SWARM_MODEL");
if(required("SWARM_PROVIDER")!=="beam")throw Error("Only managed Beam endpoints are enabled");
const startupMs=120000,cleanupMs=60000;
const {runtimeMs}=budgetWindow({budgetUsd:Number(required("SWARM_SESSION_BUDGET_USD")),hourlyUsd:Number(required("SWARM_ESTIMATED_HOURLY_USD")),startupMs,cleanupMs,maxRuntimeMs:900000});
const provider=beam({endpoint,token:key,model});
await withInference(provider,{sessionId:randomUUID(),startupMs,runtimeMs},async(resource,signal)=>{
const deadline=Date.now()+runtimeMs;
const builds=semaphore(1);
const g=await gateway({endpoint:resource.endpoint,key,model,maxRequests:60,maxTokens:120000,maxConcurrent:3,signal});
try{
 await session(q,{maxAgents:3,deadline,projects:new Set(registry.keys()),projectLimits:new Map([...registry].map(([id,p])=>[id,p.maxAgents])),recover:async job=>{
 const p=registry.get(job.project)!;
 return withInstallationToken({appId,privateKey,installationId,repositoryId:p.repositoryId},async token=>{
 const api=githubApi(p.repository,token);
 const identity=await api("GET","");
 if(identity.id!==p.repositoryId||identity.private!==false)throw Error("Repository identity mismatch");
 return observeInterrupted(api,p.repository.split("/")[0],job.id,p.branch);
 });
 },worker:async job=>{
 signal.throwIfAborted();
 const p=registry.get(job.project)!;
 return withInstallationToken({appId,privateKey,installationId,repositoryId:p.repositoryId},async token=>{
 const api=githubApi(p.repository,token);
 const identity=await api("GET","");
 if(identity.id!==p.repositoryId||identity.private!==false)throw Error("Repository identity mismatch or private checkout unsupported");
 return worker(job,p,{checkout:workspace,api,signal,agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,signal,timeoutMs:Math.max(1,Math.min(p.agentTimeoutMs,deadline-Date.now()))}),verify:(checkout,commands)=>builds.run(()=>verify(checkout,commands,image,Math.max(1,Math.min(p.verifyTimeoutMs,deadline-Date.now())),signal),signal)});
 });
 }});
}finally{await g.close();}
});
