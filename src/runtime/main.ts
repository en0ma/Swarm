import {projects} from "../projects.ts";
import {queue} from "../github/queue.ts";
import {observeInterrupted} from "../kernel/recover-session.ts";
import {session} from "../kernel/session.ts";
import {gateway} from "./gateway.ts";
import {workspace} from "./workspace.ts";
import {containerAgent} from "./container-agent.ts";
import {verify} from "./verify.ts";
import {worker} from "./worker.ts";
import {installationToken} from "../github/app.ts";
import {githubApi} from "../publisher/github.ts";
function required(name:string){const v=process.env[name];if(!v)throw Error("Missing "+name);return v;}
if(process.env.SWARM_ENABLE_LIVE!=="yes")throw Error("Live execution disabled");
const registry=await projects("projects");
if(!registry.size)throw Error("No registered projects");
const image=required("SWARM_WORKER_IMAGE");
if(!/@sha256:[a-f0-9]{64}$/.test(image))throw Error("Pinned image required");
const authors=new Set(required("SWARM_TRUSTED_AUTHORS").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean));
if(!authors.size||[...authors].some(s=>!/^[a-z0-9][a-z0-9-]{0,38}$/.test(s)))throw Error("Invalid trusted author allowlist");
const q=queue(required("GITHUB_REPOSITORY"),required("SWARM_QUEUE_TOKEN"),authors);
const appId=required("SWARM_APP_ID"),privateKey=required("SWARM_APP_KEY"),installationId=Number(required("SWARM_INSTALLATION_ID"));
const endpoint=required("SWARM_INFERENCE_ENDPOINT"),key=required("SWARM_INFERENCE_KEY"),model=required("SWARM_MODEL");
const g=await gateway({endpoint,key,model,maxRequests:60,maxTokens:120000,maxConcurrent:3});
try{
 await session(q,{maxAgents:3,deadline:Date.now()+15*60000,projects:new Set(registry.keys()),recover:async job=>{
 const p=registry.get(job.project)!;
 const credential=await installationToken({appId,privateKey,installationId,repositoryId:p.repositoryId});
 const api=githubApi(p.repository,credential.token);
 const identity=await api("GET","");
 if(identity.id!==p.repositoryId||identity.private!==false)throw Error("Repository identity mismatch");
 return observeInterrupted(api,p.repository.split("/")[0],job.id,p.branch);
 },worker:async job=>{
 const p=registry.get(job.project)!;
 const credential=await installationToken({appId,privateKey,installationId,repositoryId:p.repositoryId});
 const api=githubApi(p.repository,credential.token);
 const identity=await api("GET","");
 if(identity.id!==p.repositoryId||identity.private!==false)throw Error("Repository identity mismatch or private checkout unsupported");
 return worker(job,p,{checkout:workspace,api,agent:opts=>containerAgent({...opts,image,gatewayUrl:g.url,gatewayToken:g.token,timeoutMs:600000}),verify:(checkout,commands)=>verify(checkout,commands,image)});
 }});
}finally{await g.close();}
