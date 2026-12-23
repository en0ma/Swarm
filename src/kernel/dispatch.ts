import {assertAcyclic,ready,pool,type Task} from "../kernel.ts";
export async function dispatch(tasks:Task[],opts:{maxAgents:number;deadline:number;now?:()=>number;run:(task:Task)=>Promise<void>;onFailure:(task:Task,error:unknown)=>Promise<void>}){
 assertAcyclic(tasks);
 const now=opts.now??Date.now;
 await pool(ready(tasks),opts.maxAgents,async task=>{
 if(now()>=opts.deadline)return;
 try{await opts.run(task);}catch(error){await opts.onFailure(task,error);}
 });
}
