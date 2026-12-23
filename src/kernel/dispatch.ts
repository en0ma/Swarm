import {assertAcyclic,ready,pool,type Task} from "../kernel.ts";
export async function dispatch(tasks:Task[],opts:{maxAgents:number;deadline:number;now?:()=>number;run:(task:Task)=>Promise<void>;onFailure:(task:Task,error:unknown)=>Promise<void>}){
 assertAcyclic(tasks);
 const now=opts.now??Date.now;
 await pool(ready(tasks),opts.maxAgents,async task=>{
 if(now()>=opts.deadline)return;
 try{await opts.run(task);}catch(error){await opts.onFailure(task,error);}
 });
}

export async function dispatchWaves<T extends Task>(opts:{list:()=>Promise<T[]>;maxAgents:number;deadline:number;now?:()=>number;run:(task:T)=>Promise<void>;maxWaves?:number}){
 const now=opts.now??Date.now,seen=new Set<number>();
 const maxWaves=opts.maxWaves??20;
 if(!Number.isSafeInteger(maxWaves)||maxWaves<1)throw Error("Invalid wave limit");
 for(let wave=0;wave<maxWaves&&now()<opts.deadline;wave++){
 const tasks=await opts.list();
 assertAcyclic(tasks);
 const eligible=ready(tasks).filter(t=>!seen.has(t.id)) as T[];
 if(!eligible.length)return;
 const errors:unknown[]=[];
 await pool(eligible,opts.maxAgents,async task=>{
 if(now()>=opts.deadline||errors.length)return;
 seen.add(task.id);
 try{await opts.run(task);}catch(e){errors.push(e);}
 });
 if(errors.length)throw new AggregateError(errors,"Wave failed; reconcile before continuing");
 }
}
