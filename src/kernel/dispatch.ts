import {assertAcyclic,ready,pool,type Task} from "../kernel.ts";
export async function dispatch(tasks:Task[],opts:{maxAgents:number;deadline:number;now?:()=>number;run:(task:Task)=>Promise<void>;onFailure:(task:Task,error:unknown)=>Promise<void>}){
 assertAcyclic(tasks);
 const now=opts.now??Date.now;
 await pool(ready(tasks),opts.maxAgents,async task=>{
 if(now()>=opts.deadline)return;
 try{await opts.run(task);}catch(error){await opts.onFailure(task,error);}
 });
}

export async function dispatchWaves<T extends Task>(opts:{list:()=>Promise<T[]>;maxAgents:number;deadline:number;now?:()=>number;run:(task:T)=>Promise<void>;maxWaves?:number;projectLimits?:ReadonlyMap<string,number>}){
 const now=opts.now??Date.now,seen=new Set<number>();
 let lastProject:string|undefined;
 const maxWaves=opts.maxWaves??20;
 if(!Number.isSafeInteger(maxWaves)||maxWaves<1)throw Error("Invalid wave limit");
 for(let wave=0;wave<maxWaves&&now()<opts.deadline;wave++){
 const tasks=await opts.list();
 assertAcyclic(tasks);
 const eligible=ready(tasks).filter(t=>!seen.has(t.id)) as T[];
 if(!eligible.length)return;
 const selected:T[]=[],groups=new Map<string,T[]>();
 for(const task of eligible){const group=groups.get(task.project)??[];group.push(task);groups.set(task.project,group);}
 const keys=[...groups.keys()].sort();
 const start=lastProject===undefined?0:keys.findIndex(k=>k>lastProject!);
 const offset=start<0?0:start;
 const order=[...keys.slice(offset),...keys.slice(0,offset)];
 const counts=new Map<string,number>();
 while(selected.length<opts.maxAgents){
 let added=false;
 for(const project of order){
 const limit=opts.projectLimits?.get(project)??opts.maxAgents;
 if(!Number.isSafeInteger(limit)||limit<1)throw Error("Invalid project concurrency");
 const count=counts.get(project)??0,group=groups.get(project)!;
 if(count>=limit||!group.length)continue;
 selected.push(group.shift()!);counts.set(project,count+1);lastProject=project;added=true;
 if(selected.length>=opts.maxAgents)break;
 }
 if(!added)break;
 }
 const errors:unknown[]=[];
 await pool(selected,opts.maxAgents,async task=>{
 if(now()>=opts.deadline||errors.length)return;
 seen.add(task.id);
 try{await opts.run(task);}catch(e){errors.push(e);}
 });
 if(errors.length)throw new AggregateError(errors,"Wave failed; reconcile before continuing");
 }
}
