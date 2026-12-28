import {runProcess} from "./process.ts";
import {realpath} from "node:fs/promises";
import {randomUUID} from "node:crypto";
export async function verify(checkout:string,commands:string[][],image:string,timeoutMs=120000,signal?:AbortSignal){
 signal?.throwIfAborted();
 const deadline=Date.now()+timeoutMs;
 const root=await realpath(checkout);
 if(root==="/"||root.includes(",")||!/^(?:sha256:[a-f0-9]{64}|[^\s]+@sha256:[a-f0-9]{64})$/.test(image)||!process.getuid||process.getuid()===0)throw Error("Unsafe verification configuration");
 const env={PATH:"/usr/bin:/bin"};
 for(const command of commands){
 signal?.throwIfAborted();
 if(Date.now()>=deadline)throw Error("Verification deadline exceeded");
 if(!command.length||!command[0]||command.some(x=>typeof x!=="string"||x.includes("\0")))throw Error("Invalid command");
 const name="swarm-verify-"+randomUUID();
 try{
 const result=await runProcess("docker",["run","--pull","never","--rm","--name",name,"--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--pids-limit","128","--memory","2g","--cpus","1","--user",process.getuid()+":"+process.getgid!(),"--tmpfs","/tmp:rw,nosuid,nodev,size=256m","--mount","type=bind,src="+root+",dst=/workspace","--workdir","/workspace","--env","HOME=/tmp","--entrypoint",command[0],image,...command.slice(1)],{cwd:root,env,timeoutMs:Math.max(1,deadline-Date.now()),signal});
 if(result.code!==0)return false;
 }finally{
 const r=await runProcess("docker",["rm","-f",name],{cwd:"/tmp",env,timeoutMs:10000});
 if(r.code!==0&&!r.output.includes("No such container"))throw Error("Verification cleanup uncertain");
 }
 }
 return true;
}
