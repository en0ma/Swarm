import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
export type RegisteredProject={id:string;repository:string;branch:string;verify:string[][];repositoryId:number;maxAgents:number;agentTimeoutMs:number;verifyTimeoutMs:number};
export async function projects(dir:string){
 const result=new Map<string,RegisteredProject>();
 const repositoryIds=new Set<number>(),repositoryNames=new Set<string>();
 for(const name of (await readdir(dir)).sort()){
 if(!name.endsWith(".json")||name==="example.json")continue;
 const p=JSON.parse(await readFile(join(dir,name),"utf8"));
 if(!/^[a-z0-9-]+$/.test(p.id)||name!==p.id+".json"||result.has(p.id)||typeof p.repository!=="string"||!/^([\w.-]+)\/([\w.-]+)$/.test(p.repository)||p.repository.split("/").some((x:string)=>x==="."||x==="..")||typeof p.branch!=="string"||!/^[\w][\w./-]*$/.test(p.branch)||p.branch.includes("..")||!Number.isSafeInteger(p.repositoryId)||p.repositoryId<1||p.autoMerge!==false||!Array.isArray(p.verify)||!p.verify.length||!p.verify.every((c:unknown)=>Array.isArray(c)&&c.length>0&&c.every(x=>typeof x==="string"&&x.length>0&&!x.includes("\0"))))throw Error("Invalid project: "+name);
 const maxAgents=p.maxAgents??1,agentTimeoutMs=p.agentTimeoutMs??600000,verifyTimeoutMs=p.verifyTimeoutMs??120000;
 if(!Number.isSafeInteger(maxAgents)||maxAgents<1||maxAgents>3||!Number.isSafeInteger(agentTimeoutMs)||agentTimeoutMs<1000||agentTimeoutMs>600000||!Number.isSafeInteger(verifyTimeoutMs)||verifyTimeoutMs<1000||verifyTimeoutMs>120000)throw Error("Invalid project limits: "+name);
 const repo=p.repository.toLowerCase();
 if(repositoryIds.has(p.repositoryId)||repositoryNames.has(repo))throw Error("Duplicate repository: "+name);
 repositoryIds.add(p.repositoryId);repositoryNames.add(repo);
 result.set(p.id,{id:p.id,repository:p.repository,branch:p.branch,repositoryId:p.repositoryId,verify:p.verify,maxAgents,agentTimeoutMs,verifyTimeoutMs});
 }
 return result;
}
