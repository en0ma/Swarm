import {validateChanges,taskBranch} from "./policy.ts";
export type Change={path:string;content:string|null};
export type Api=(method:string,path:string,body?:unknown)=>Promise<any>;
export function githubApi(repo:string,token:string):Api{
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)||repo.split("/").some(p=>p==="."||p===".."))throw Error("Invalid repository");
 return async(method,path,body)=>{
 const r=await fetch("https://api.github.com/repos/"+repo+path,{method,redirect:"error",headers:{authorization:"Bearer "+token,accept:"application/vnd.github+json","content-type":"application/json","X-GitHub-Api-Version":"2022-11-28"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Object.assign(Error("GitHub API failed: "+r.status),{status:r.status});
 return r.json();
 };
}
// Trusted caller must supply independently validated regular-file changes only.
export async function publish(api:Api,opts:{issue:number;base:string;baseSha:string;changes:Change[];title:string}){
 validateChanges(opts.changes.map(c=>c.path));
 if(new Set(opts.changes.map(c=>c.path)).size!==opts.changes.length)throw Error("Duplicate path");
 if(!/^[a-f0-9]{40}$/.test(opts.baseSha)||! /^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(opts.base)||opts.base.includes(".."))throw Error("Invalid base");
 if(opts.changes.reduce((n,c)=>n+Buffer.byteLength(c.content??""),0)>500000)throw Error("Change size limit");
 const branch=taskBranch(opts.issue);
 const current=await api("GET","/git/ref/heads/"+encodeURIComponent(opts.base));
 if(current.object.sha!==opts.baseSha)throw Error("Base moved; revalidate");
 const existing=await api("GET","/pulls?state=all&head="+encodeURIComponent(current.object.url.split("/repos/")[1].split("/")[0]+":"+branch)+"&base="+encodeURIComponent(opts.base));
 if(existing.length)throw Error("Existing PR requires reconciliation");
 const base=await api("GET","/git/commits/"+opts.baseSha);
 const tree=await api("POST","/git/trees",{base_tree:base.tree.sha,tree:opts.changes.map(c=>({path:c.path,mode:"100644",type:"blob",...(c.content===null?{sha:null}:{content:c.content})}))});
 const commit=await api("POST","/git/commits",{message:"Swarm task #"+opts.issue,tree:tree.sha,parents:[opts.baseSha]});
 // Never overwrite an existing branch; interrupted publication requires reconciliation.
 await api("POST","/git/refs",{ref:"refs/heads/"+branch,sha:commit.sha});
 const pr=await api("POST","/pulls",{title:opts.title,head:branch,base:opts.base,body:"Swarm task #"+opts.issue+". Human review required.",draft:true});
 return {url:pr.html_url,number:pr.number,branch,sha:commit.sha};
}
