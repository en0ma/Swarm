import {expiredResources} from "./orphans.ts";
import type {Provider} from "./lifecycle.ts";
export function runpod(opts:{apiKey:string;image:string;gpuId:string;inferenceKey:string;namespace:string},request:typeof fetch=fetch):Provider & {reconcile(opts:{now:number;maxAgeMs:number;activeSessions:ReadonlySet<string>;apply?:boolean}):Promise<string[]>}{
 if(!opts.apiKey||!opts.inferenceKey||!opts.gpuId||!/@sha256:[a-f0-9]{64}$/.test(opts.image)||!/^[a-z0-9-]{1,32}$/.test(opts.namespace))throw Error("Invalid RunPod configuration");
 const name=(id:string)=>{if(!/^[a-zA-Z0-9-]{1,64}$/.test(id))throw Error("Invalid session");return "swarm-"+opts.namespace+"-"+id;};
 async function api(method:string,path:string,signal:AbortSignal,body?:unknown){
 const r=await request("https://api.runpod.io/v2/pods"+path,{method,signal,redirect:"error",headers:{authorization:"Bearer "+opts.apiKey,"content-type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok&&!(method==="DELETE"&&r.status===404))throw Error("RunPod API "+r.status);
 return method==="DELETE"?null:r.json();
 }
 const podId=(id:unknown)=>{if(typeof id!=="string"||!/^[a-z0-9]+$/.test(id))throw Error("Invalid pod ID");return id;};
 async function matching(session:string,signal:AbortSignal){
 const rows=await api("GET","",signal);
 if(!Array.isArray(rows))throw Error("Unrecognized RunPod list response");
 return rows.filter(p=>p.name===name(session));
 }
 return {
 async reconcile(policy){
 const signal=AbortSignal.timeout(30000);
 const rows=await api("GET","",signal);
 if(!Array.isArray(rows))throw Error("Unrecognized RunPod list response");
 const candidates=expiredResources(rows,{...policy,namespace:opts.namespace});
 const ids=candidates.map(p=>podId(p.id));
 if(policy.apply===true){
 for(const id of ids)await api("DELETE","/"+id,signal);
 const remaining=await api("GET","",signal);
 if(!Array.isArray(remaining)||remaining.some(p=>ids.includes(p.id)))throw Error("Orphan cleanup unconfirmed");
 }
 return ids;
 },
 async provision(session,signal){
 if((await matching(session,signal)).length)throw Error("Existing session pod; reconcile first");
 const p=await api("POST","",signal,{name:name(session),image:opts.image,gpu:{id:opts.gpuId,count:1},disk:50});
 const id=podId(p.id);
 return {id,endpoint:"https://"+id+"-8000.proxy.runpod.net/v1"};
 },
 async ready(resource,signal){
 const expected="https://"+podId(resource.id)+"-8000.proxy.runpod.net/v1";
 if(resource.endpoint!==expected)throw Error("Unexpected endpoint");
 const r=await request(expected+"/models",{signal,redirect:"error",headers:{authorization:"Bearer "+opts.inferenceKey}});
 if(!r.ok)return false;
 const data=await r.json();return Array.isArray(data.data)&&data.data.length>0;
 },
 async destroy(session){
 const signal=AbortSignal.timeout(30000);
 for(const p of await matching(session,signal))await api("DELETE","/"+podId(p.id),signal);
 if((await matching(session,signal)).length)throw Error("RunPod cleanup unconfirmed");
 }
 };
}
