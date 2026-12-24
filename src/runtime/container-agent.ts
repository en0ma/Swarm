import {mkdtemp,rm,chmod} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {relay} from "./relay.ts";
import {runProcess} from "./process.ts";
export async function containerAgent(opts:{checkout:string;prompt:string;image:string;gatewayUrl:string;gatewayToken:string;timeoutMs:number;signal?:AbortSignal}){
 opts.signal?.throwIfAborted();
 if(!/^(?:sha256:[a-f0-9]{64}|[^\s]+@sha256:[a-f0-9]{64})$/.test(opts.image))throw Error("Pinned image required");
 if(!opts.checkout.startsWith("/")||opts.checkout.includes(",")||opts.checkout==="/")throw Error("Invalid checkout");
 if(typeof process.getuid!=="function"||process.getuid()===0)throw Error("Non-root runner required");
 const dir=await mkdtemp(join(tmpdir(),"swarm-socket-"));
 const socket=join(dir,"inference.sock"),name="swarm-"+randomUUID();
 const env={PATH:"/usr/bin:/bin"};
 try{
 const r=await relay(socket,opts.gatewayUrl,opts.gatewayToken);
 try{
 await chmod(socket,0o600);
 const result=await runProcess("docker",["run","--pull","never","--rm","--name",name,"--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--pids-limit","128","--memory","2g","--cpus","1","--user",process.getuid()+":"+process.getgid!(),"--tmpfs","/tmp:rw,nosuid,nodev,size=256m","--mount","type=bind,src="+opts.checkout+",dst=/workspace","--mount","type=bind,src="+socket+",dst=/inference.sock,readonly","--workdir","/workspace","--env","HOME=/tmp","--entrypoint","node",opts.image,"/opt/swarm/entry.ts",opts.prompt],{cwd:opts.checkout,env,timeoutMs:opts.timeoutMs,signal:opts.signal});
 if(result.code!==0)throw Error("Container agent failed");
 }finally{
 try{
 const cleanup=await runProcess("docker",["rm","-f",name],{cwd:dir,env,timeoutMs:10000});
 if(cleanup.code!==0&&!cleanup.output.includes("No such container"))throw Error("Container cleanup uncertain");
 }finally{await r.close();}
 }
 }finally{await rm(dir,{recursive:true,force:true});}
}
