import type {Entry,Journal} from "./journal.ts";
export function githubJournal(opts:{repository:string;branch:string;token:string;request?:typeof fetch}):Journal{
 if(!/^[\w.-]+\/[\w.-]+$/.test(opts.repository)||opts.branch!=="swarm-journal"||!opts.token)throw Error("Invalid journal configuration");
 const request=opts.request??fetch;
 const path=(key:string)=>{if(!/^[a-f0-9]{64}:[a-z][a-z0-9-]{0,39}$/.test(key))throw Error("Invalid journal key");return "https://api.github.com/repos/"+opts.repository+"/contents/journal/"+key.replace(":","/")+".json";};
 const headers={Authorization:"Bearer "+opts.token,Accept:"application/vnd.github+json","Content-Type":"application/json","X-GitHub-Api-Version":"2022-11-28"};
 async function read(key:string):Promise<{entry:Entry;sha:string}|undefined>{
 const r=await request(path(key)+"?ref="+opts.branch,{headers,signal:AbortSignal.timeout(30000)});
 if(r.status===404)return undefined;
 if(!r.ok)throw Error("Journal read "+r.status);
 const row=await r.json();if(row.type!=="file"||row.encoding!=="base64"||!/^[a-f0-9]{40}$/.test(row.sha))throw Error("Invalid journal file");
 const entry=JSON.parse(Buffer.from(row.content,"base64").toString("utf8"));
 if(entry.state!=="pending"&&(entry.state!=="created"||!Number.isSafeInteger(entry.number)||entry.number<=0))throw Error("Invalid journal entry");
 return {entry,sha:row.sha};
 }
 async function write(key:string,entry:Entry,sha?:string){
 const r=await request(path(key),{method:"PUT",headers,body:JSON.stringify({message:"Swarm journal "+entry.state,branch:opts.branch,content:Buffer.from(JSON.stringify(entry)).toString("base64"),...(sha?{sha}:{})}),signal:AbortSignal.timeout(30000)});
 if(r.status!==(sha?200:201))throw Error("Journal write uncertain or rejected: "+r.status);
 }
 return {read:async key=>(await read(key))?.entry,reserve:async key=>{await write(key,{state:"pending"});},commit:async(key,number)=>{const prior=await read(key);if(prior?.entry.state!=="pending")throw Error("Missing pending reservation");await write(key,{state:"created",number},prior.sha);}};
}
