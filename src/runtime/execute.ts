import type {AgentAdapter,AgentTask} from "./adapter.ts";
export async function execute(task:AgentTask,adapter:AgentAdapter,verify:()=>Promise<boolean>,publish:()=>Promise<string>){
 const result=await adapter.run(task);
 if(result.exitCode!==0)return {state:"failed",reason:"Agent failed"} as const;
 if(!await verify())return {state:"failed",reason:"Verification failed"} as const;
 const deliverable=await publish();
 return {state:"review",deliverable} as const;
}
