import type {Task} from "../kernel.ts";
export type Job=Task & {prompt:string;attempts:number};
export function queue(repo:string,token:string){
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
 const m=(row.body??"").match(/<!-- swarm-task\s*([\s\S]*?)-->/);
 if(!m)continue;
 const meta=JSON.parse(m[1]);
 if(typeof meta.project!=="string"||!Array.isArray(meta.dependsOn)||!meta.dependsOn.every((n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0))throw Error("Invalid task "+row.number);
 const state=row.state==="closed"&&labels.includes("swarm:done")?"done":row.state==="open"&&labels.includes("swarm:ready")&&!labels.some((l:string)=>["swarm:running","swarm:blocked","swarm:review","swarm:failed"].includes(l))?"ready":"blocked";
 jobs.push({id:row.number,project:meta.project,dependsOn:meta.dependsOn,priority:Number.isFinite(meta.priority)?meta.priority:0,state,prompt:row.title+"\n"+row.body,attempts:0});
 }
 if(rows.length<100)return jobs;
 }
 throw Error("Queue pagination limit");
 },
 async transition(id:number,expected:string,next:string){
 if(!Number.isSafeInteger(id)||id<1||!["ready","running","review","failed","blocked"].includes(expected)||!["ready","running","review","failed","blocked"].includes(next))throw Error("Invalid transition");
 const row=await api("GET","/issues/"+id);
 const labels=row.labels.map((l:any)=>l.name);
 if(row.state!=="open"||!labels.includes("swarm:"+expected))throw Error("Issue state changed");
 // Single trusted runner is required; GitHub label updates are not CAS.
 await api("PATCH","/issues/"+id,{labels:[...labels.filter((l:string)=>!["ready","running","review","failed","blocked"].some(s=>l==="swarm:"+s)),"swarm:"+next]});
 },
 async comment(id:number,body:string){if(!Number.isSafeInteger(id)||id<1)throw Error("Invalid issue");await api("POST","/issues/"+id+"/comments",{body});}
 };
}
