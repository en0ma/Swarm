import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
export type RegisteredProject={id:string;repository:string;branch:string;verify:string[][];repositoryId:number};
export async function projects(dir:string){
 const result=new Map<string,RegisteredProject>();
 for(const name of (await readdir(dir)).sort()){
 if(!name.endsWith(".json")||name==="example.json")continue;
 const p=JSON.parse(await readFile(join(dir,name),"utf8"));
 if(!/^[a-z0-9-]+$/.test(p.id)||name!==p.id+".json"||result.has(p.id)||typeof p.repository!=="string"||!/^([\w.-]+)\/([\w.-]+)$/.test(p.repository)||p.repository.split("/").some((x:string)=>x==="."||x==="..")||typeof p.branch!=="string"||!/^[\w][\w./-]*$/.test(p.branch)||p.branch.includes("..")||!Number.isSafeInteger(p.repositoryId)||p.repositoryId<1||p.autoMerge!==false||!Array.isArray(p.verify)||!p.verify.length||!p.verify.every((c:unknown)=>Array.isArray(c)&&c.length>0&&c.every(x=>typeof x==="string"&&x.length>0&&!x.includes("\0"))))throw Error("Invalid project: "+name);
 result.set(p.id,{id:p.id,repository:p.repository,branch:p.branch,repositoryId:p.repositoryId,verify:p.verify});
 }
 return result;
}
