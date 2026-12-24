import {posix} from "node:path";
export function validateChanges(paths:string[],maxFiles=50){
 if(!paths.length||paths.length>maxFiles)throw Error("Invalid change count");
 for(const path of paths){
  if(!path||path.includes("\\")||/[\x00-\x1f\x7f]/.test(path)||posix.isAbsolute(path)||path.split("/").some(p=>p===".."||p==="."||!p))throw Error("Unsafe path");
  const lower=path.toLowerCase();
  if(lower.split("/").includes(".git")||lower.startsWith(".github/")||lower.startsWith(".swarm")||lower.split("/").some(p=>p===".env"||p.startsWith(".env.")||p.endsWith(".pem")||p.endsWith(".key")))throw Error("Protected path: "+path);
 }
}
export function taskBranch(id:number){
 if(!Number.isSafeInteger(id)||id<1)throw Error("Invalid issue id");
 return "swarm/task-"+id;
}
