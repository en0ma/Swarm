import {dispatch} from "./dispatch.ts";
import type {Job} from "../github/queue.ts";
export interface Queue {list():Promise<Job[]>;transition(id:number,expected:string,next:string):Promise<void>;comment(id:number,body:string):Promise<void>}
export async function session(q:Queue,opts:{maxAgents:number;deadline:number;projects:Set<string>;worker:(job:Job)=>Promise<{url:string}>}){
 const jobs=await q.list();
 const byId=new Map(jobs.map(j=>[j.id,j]));
 await dispatch(jobs,{maxAgents:opts.maxAgents,deadline:opts.deadline,run:async task=>{
 const job=byId.get(task.id)!;
 if(!opts.projects.has(job.project))return;
 await q.transition(job.id,"ready","running");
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
