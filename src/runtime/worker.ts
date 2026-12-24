import {workspace} from "./workspace.ts";
import {snapshot,changes} from "../publisher/snapshot.ts";
import {publish,type Api} from "../publisher/github.ts";
import type {Job} from "../github/queue.ts";
export interface Project {repository:string;branch:string;verify:string[][]}
export interface WorkerDependencies {
 checkout:typeof workspace;
 agent:(opts:{checkout:string;prompt:string;id:number})=>Promise<void>;
 verify:(checkout:string,commands:string[][])=>Promise<boolean>;
 api:Api;
 signal?:AbortSignal;
}
export async function worker(job:Job,project:Project,deps:WorkerDependencies){
 deps.signal?.throwIfAborted();
 const w=await deps.checkout(project.repository,project.branch);
 try{
 deps.signal?.throwIfAborted();
 const before=await snapshot(w.checkout);
 await deps.agent({checkout:w.checkout,prompt:job.prompt,id:job.id});
 deps.signal?.throwIfAborted();
 const after=await snapshot(w.checkout);
 const patch=changes(before,after);
 if(!await deps.verify(w.checkout,project.verify))throw Error("Verification failed");
 deps.signal?.throwIfAborted();
 const verified=await snapshot(w.checkout);
 // Verification must not alter the proposed deliverable.
 if(JSON.stringify(changes(before,verified))!==JSON.stringify(patch))throw Error("Verification changed workspace");
 deps.signal?.throwIfAborted();
 return await publish(deps.api,{issue:job.id,base:project.branch,baseSha:w.baseSha,changes:patch,title:"Swarm task #"+job.id});
 }finally{await w.cleanup();}
}
