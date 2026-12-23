import {dispatch} from "./dispatch.ts";
import type {Job} from "../github/queue.ts";
export interface Queue {list():Promise<Job[]>;transition(id:number,expected:string,next:string,fingerprint?:string):Promise<void>;comment(id:number,body:string):Promise<void>}
export async function session(q:Queue,opts:{maxAgents:number;deadline:number;projects:Set<string>;recover?:(job:Job)=>Promise<{state:string;url?:string}>;worker:(job:Job)=>Promise<{url:string}>}){
 let jobs=await q.list();
 if(opts.recover){
 for(const job of jobs){
 if(!opts.projects.has(job.project)||!["running","review"].includes(job.state))continue;
 const result=await opts.recover(job);
 if(!["review","done","blocked"].includes(result.state))throw Error("Invalid recovery state");
 if(result.state!==job.state){
 if(result.url)await q.comment(job.id,"Recovered deliverable: "+result.url);
 await q.transition(job.id,job.state,result.state);
 }
 }
 jobs=await q.list();
 }
 const byId=new Map(jobs.map(j=>[j.id,j]));
 await dispatch(jobs,{maxAgents:opts.maxAgents,deadline:opts.deadline,run:async task=>{
 const job=byId.get(task.id)!;
 if(!opts.projects.has(job.project))return;
 await q.transition(job.id,"ready","running",job.fingerprint);
 try{
 const result=await opts.worker(job);
 const url=new URL(result.url);
 if(url.origin!=="https://github.com"||!/^\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(url.pathname))throw Error("Invalid deliverable URL");
 await q.comment(job.id,"Draft deliverable: "+url.href);
 await q.transition(job.id,"running","review");
 }catch{
 // A publish may have succeeded before a network failure. Never auto-retry.
 await q.transition(job.id,"running","blocked");
 }
 },onFailure:async()=>{throw Error("Queue transition failed; reconciliation required");}});
}
