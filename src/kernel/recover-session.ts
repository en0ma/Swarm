import {taskBranch} from "../publisher/policy.ts";
import type {Api} from "../publisher/github.ts";
export async function observeInterrupted(api:Api,owner:string,issue:number,base:string){
 const branch=taskBranch(issue);
 const prs=await api("GET","/pulls?state=all&head="+encodeURIComponent(owner+":"+branch)+"&base="+encodeURIComponent(base));
 if(!Array.isArray(prs)||prs.length>1)throw Error("Ambiguous pull request history");
 if(prs.length===1){
 const p=prs[0];
 if(p.merged_at)return {state:"done",url:p.html_url};
 if(p.state==="open")return {state:"review",url:p.html_url};
 return {state:"blocked"};
 }
 try{await api("GET","/git/ref/heads/"+encodeURIComponent(branch));}
 catch(e){if((e as {status?:number}).status!==404)throw e;}
 // No branch does not prove no work or cost occurred. Require human retry.
 return {state:"blocked"};
}
