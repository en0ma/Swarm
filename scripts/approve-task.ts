import {approvalFingerprint} from "../src/github/approval.ts";
import {leaseMetadata} from "../src/github/lease.ts";
import {projects} from "../src/projects.ts";
const repo=process.env.GITHUB_REPOSITORY,token=process.env.GITHUB_TOKEN;
const id=Number(process.argv[2]),expected=process.argv[3];
if(!repo||!token||!Number.isSafeInteger(id)||id<1||!expected||!/^[a-f0-9]{64}$/.test(expected))throw Error("Usage: node scripts/approve-task.ts ISSUE FULL_SHA256");
const authors=new Set((process.env.SWARM_TRUSTED_AUTHORS??"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean));
const registry=await projects("projects");
async function api(method:string,body?:unknown){
 const r=await fetch("https://api.github.com/repos/"+repo+"/issues/"+id,{method,redirect:"error",headers:{authorization:"Bearer "+token,accept:"application/vnd.github+json","content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Approval API "+r.status);
 return r.json();
}
const row=await api("GET");
if(row.pull_request||row.state!=="open"||!authors.has(String(row.user?.login??"").toLowerCase()))throw Error("Issue not eligible");
const fingerprint=approvalFingerprint(row);
if(fingerprint!==expected)throw Error("Issue content differs from reviewed fingerprint");
const m=(row.body??"").match(/<!-- swarm-task\s*([\s\S]*?)-->/);
if(!m)throw Error("Missing task metadata");
const meta=JSON.parse(m[1]);
if(!registry.has(meta.project)||!Array.isArray(meta.dependsOn)||!meta.dependsOn.every((n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0&&n!==id))throw Error("Invalid task metadata");
const labels=row.labels.map((l:{name:string})=>l.name);
const lease=leaseMetadata(labels);
if(lease.attempts!==0||lease.leaseUntil||labels.some((l:string)=>["swarm:running","swarm:review","swarm:done","swarm:failed","swarm:blocked"].includes(l)))throw Error("Previously executed or blocked task requires reconciliation");
await api("PATCH",{labels:[...labels.filter((l:string)=>!l.startsWith("swarm:approved:")&&l!=="swarm:ready"),"swarm:approved:"+fingerprint.slice(0,24),"swarm:ready"]});
console.log("Approved task #"+id+" at "+fingerprint);
