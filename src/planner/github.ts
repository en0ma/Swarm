import {materialize,type PlannedIssue} from "./materialize.ts";
export async function publishPlan(input:unknown,opts:{repository:string;token:string;author:string;registered:ReadonlySet<string>;request?:typeof fetch}){
 if(!/^[\w.-]+\/[\w.-]+$/.test(opts.repository)||!opts.token)throw Error("Invalid queue configuration");
 const request=opts.request??fetch;
 const api=async(path:string,method="GET",body?:unknown)=>{
 const r=await request("https://api.github.com/repos/"+opts.repository+"/issues"+path,{method,headers:{Authorization:"Bearer "+opts.token,Accept:"application/vnd.github+json","Content-Type":"application/json","X-GitHub-Api-Version":"2022-11-28"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("GitHub issue API "+r.status);return r.json();
 };
 const normalize=(i:any):PlannedIssue=>({number:i.number,title:i.title,body:i.body??"",author:i.user?.login??""});
 return materialize(input,{registered:opts.registered,author:opts.author,list:async()=>{const rows:PlannedIssue[]=[];for(let page=1;page<=100;page++){const batch=await api("?state=all&per_page=100&page="+page);if(!Array.isArray(batch))throw Error("Invalid issue list");rows.push(...batch.filter(i=>!i.pull_request).map(normalize));if(batch.length<100)return rows;}throw Error("Issue listing limit exceeded");},create:async(title,body)=>normalize(await api("","POST",{title,body}))});
}
