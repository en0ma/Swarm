import {ready,assertAcyclic,type Task} from "./kernel.ts";
const repo=process.env.GITHUB_REPOSITORY;
const token=process.env.GITHUB_TOKEN;
if(!repo || !token) throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN required");
const tasks:Task[]=[];
for(let page=1;;page++){
 const res=await fetch("https://api.github.com/repos/"+repo+"/issues?state=all&per_page=100&page="+page,{headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}});
 if(!res.ok) throw new Error("GitHub API "+res.status);
 const rows=await res.json() as any[];
 for(const row of rows){
  if(row.pull_request) continue;
  const labels=row.labels.map((l:any)=>l.name);
  if(!labels.some((l:string)=>l.startsWith("swarm:"))) continue;
  const match=(row.body??"").match(/<!-- swarm-task\s*([\s\S]*?)-->/);
  if(!match) continue;
  const meta=JSON.parse(match[1]);
  if(typeof meta.project!=="string"||!Array.isArray(meta.dependsOn)||!meta.dependsOn.every(Number.isSafeInteger)) throw new Error("Invalid task "+row.number);
  tasks.push({id:row.number,project:meta.project,dependsOn:meta.dependsOn,state:labels.includes("swarm:done")&&row.state==="closed"?"done":labels.includes("swarm:ready")&&row.state==="open"?"ready":"blocked",priority:Number.isFinite(meta.priority)?meta.priority:0});
 }
 if(rows.length<100) break;
}
assertAcyclic(tasks);
console.log(JSON.stringify({mode:"dry-run",ready:ready(tasks).map(t=>({id:t.id,project:t.project})),total:tasks.length},null,2));
