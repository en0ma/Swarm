import {leaseMetadata,nextLease} from "./lease.ts";
import {approved,approvalFingerprint} from "./approval.ts";
import type {Task} from "../kernel.ts";
export type Job=Task & {prompt:string;attempts:number;fingerprint?:string;leaseUntil?:number;admissionReason?:string};
export function queue(repo:string,token:string,trustedAuthors:ReadonlySet<string>=new Set()){
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||repo.split("/").some(p=>p==="."||p===".."))throw Error("Invalid control repository");
 async function api(method:string,path:string,body?:unknown){
 const r=await fetch("https://api.github.com/repos/"+repo+path,{method,redirect:"error",headers:{authorization:"Bearer "+token,accept:"application/vnd.github+json","content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Queue API "+r.status);return r.json();
 }
 return {
 async list():Promise<Job[]>{
 const jobs:Job[]=[];
 for(let page=1;page<=100;page++){
 const rows=await api("GET","/issues?state=all&per_page=100&page="+page);
 for(const row of rows){
 if(row.pull_request)continue;
 const labels=row.labels.map((l:any)=>l.name);
 if(!trustedAuthors.has(String(row.user?.login??"").toLowerCase()))continue;
 const m=(row.body??"").match(/<!-- swarm-task\s*([\s\S]*?)-->/);
 if(!m)continue;
 const meta=JSON.parse(m[1]);
 if(typeof meta.project!=="string"||!Array.isArray(meta.dependsOn)||!meta.dependsOn.every((n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0))throw Error("Invalid task "+row.number);
 const active=["ready","running","review","failed","blocked","done"].filter(s=>labels.includes("swarm:"+s));
 const state=active.length===1?(row.state==="closed"&&active[0]==="done"?"done":row.state==="open"&&active[0]!=="done"?active[0]:"blocked"):"blocked";
 const lease=leaseMetadata(labels);
 const admissionReason=active.length!==1?"state-label-count:"+active.length:state==="blocked"?"issue-state:"+row.state+":"+active[0]:state==="ready"&&!approved(row,labels)?"approval-mismatch":state==="ready"&&lease.attempts>=3?"attempt-limit":state==="ready"&&lease.leaseUntil>Date.now()?"active-lease":"eligible";
 jobs.push({id:row.number,project:meta.project,dependsOn:meta.dependsOn,priority:Number.isFinite(meta.priority)?meta.priority:0,state:state==="ready"&&(!approved(row,labels)||lease.attempts>=3||lease.leaseUntil>Date.now())?"blocked":state,admissionReason,fingerprint:approvalFingerprint(row),prompt:row.title+"\n"+row.body,...lease});
 }
 if(rows.length<100)return jobs;
 }
 throw Error("Queue pagination limit");
 },
 async transition(id:number,expected:string,next:string,fingerprint?:string){
 if(!Number.isSafeInteger(id)||id<1||!["ready","running","review","failed","blocked"].includes(expected)||!["ready","running","review","failed","blocked","done"].includes(next))throw Error("Invalid transition");
 const row=await api("GET","/issues/"+id);
 const labels=row.labels.map((l:any)=>l.name);
 if(row.state!=="open"||!labels.includes("swarm:"+expected)||labels.filter((l:string)=>["ready","running","review","failed","blocked","done"].some(s=>l==="swarm:"+s)).length!==1)throw Error("Issue state changed");
 if(expected==="ready"&&next==="running"&&(!trustedAuthors.has(String(row.user?.login??"").toLowerCase())||!approved(row,labels)||fingerprint!==approvalFingerprint(row)))throw Error("Task approval changed");
 const admission=expected==="ready"&&next==="running";
 const metadata=admission?nextLease(labels,Date.now()):labels.filter((l:string)=>l.startsWith("swarm:attempt:"));
 // Single trusted runner is required; GitHub label updates are not CAS.
 await api("PATCH","/issues/"+id,{state:next==="done"?"closed":"open",labels:[...labels.filter((l:string)=>!l.startsWith("swarm:attempt:")&&!l.startsWith("swarm:lease:")&&!["ready","running","review","failed","blocked","done"].some(s=>l==="swarm:"+s)),...metadata,"swarm:"+next]});
 },
 async comment(id:number,body:string){if(!Number.isSafeInteger(id)||id<1)throw Error("Invalid issue");await api("POST","/issues/"+id+"/comments",{body});}
 };
}
