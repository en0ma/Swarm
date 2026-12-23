import {spawn} from "node:child_process";
export async function runProcess(command:string,args:string[],opts:{cwd:string;env:Record<string,string>;timeoutMs:number;maxOutput?:number}):Promise<{code:number;output:string}>{
 return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{cwd:opts.cwd,env:opts.env,stdio:["ignore","pipe","pipe"],detached:true});
  let output="",failure:Error|undefined;
  const stop=(reason:Error)=>{if(failure)return;failure=reason;if(child.pid)try{process.kill(-child.pid,"SIGKILL");}catch{}};
  const timer=setTimeout(()=>stop(Error("Process timeout")),opts.timeoutMs);
  const collect=(chunk:Buffer)=>{if(output.length+chunk.length>(opts.maxOutput??1000000))stop(Error("Output limit"));else output+=chunk.toString();};
  child.stdout.on("data",collect);child.stderr.on("data",collect);
  child.once("error",e=>{clearTimeout(timer);reject(e);});
  child.once("close",code=>{clearTimeout(timer);if(failure)reject(failure);else resolve({code:code??1,output});});
 });
}
