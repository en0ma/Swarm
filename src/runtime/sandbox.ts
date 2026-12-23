import {runProcess} from "./process.ts";
import {realpath} from "node:fs/promises";
import {isAbsolute} from "node:path";
export async function sandbox(opts:{workspace:string;image:string;args:string[];timeoutMs:number;name:string}){
 const workspace=await realpath(opts.workspace);
 if(!isAbsolute(workspace)||workspace==="/"||workspace.includes(","))throw Error("Invalid workspace");
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(opts.name))throw Error("Invalid container name");
 if(!/@sha256:[a-f0-9]{64}$/.test(opts.image))throw Error("Image must be digest pinned");
 const env={PATH:process.env.PATH??"/usr/bin:/bin"};
 try{return await runProcess("docker",["run","--rm","--name",opts.name,"--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--pids-limit","128","--memory","2g","--cpus","1","--user","1000:1000","--tmpfs","/tmp:rw,nosuid,nodev,size=256m","--mount","type=bind,src="+workspace+",dst=/workspace","--workdir","/workspace",opts.image,...opts.args],{cwd:workspace,env,timeoutMs:opts.timeoutMs});}
 finally{await runProcess("docker",["rm","-f",opts.name],{cwd:workspace,env,timeoutMs:10000}).catch(()=>{});}
}
