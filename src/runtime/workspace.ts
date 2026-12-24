import {mkdtemp,rm,mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {runProcess} from "./process.ts";
export async function workspace(repository:string,branch:string){
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)||repository.split("/").some(p=>p==="."||p===".."))throw Error("Invalid repository");
 if(!/^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(branch)||branch.includes(".."))throw Error("Invalid branch");
 const root=await mkdtemp(join(tmpdir(),"swarm-"));
 const checkout=join(root,"checkout"),home=join(root,"home");
 await mkdir(home);
 const env={PATH:"/usr/bin:/bin",HOME:home,GIT_CONFIG_NOSYSTEM:"1",GIT_CONFIG_GLOBAL:"/dev/null",GIT_TERMINAL_PROMPT:"0"};
 try{
 const r=await runProcess("git",["-c","core.hooksPath=/dev/null","clone","--depth","1","--single-branch","--branch",branch,"--","https://github.com/"+repository+".git",checkout],{cwd:root,env,timeoutMs:120000});
 if(r.code!==0)throw Error("Clone failed");
 const sha=await runProcess("git",["rev-parse","HEAD"],{cwd:checkout,env,timeoutMs:10000});
 if(sha.code!==0||! /^[a-f0-9]{40}$/.test(sha.output.trim()))throw Error("Invalid base SHA");
 await rm(join(checkout,".git"),{recursive:true,force:true});
 return {root,checkout,home,baseSha:sha.output.trim(),cleanup:()=>rm(root,{recursive:true,force:true})};
 }catch(e){await rm(root,{recursive:true,force:true});throw e;}
}
