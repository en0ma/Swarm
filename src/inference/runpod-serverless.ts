import type {Provider} from "./lifecycle.ts";
export function runpodServerless(opts:{endpoint:string;token:string;model:string},request:typeof fetch=fetch):Provider{
 const endpoint=opts.endpoint.replace(/\/$/,"");
 if(!/^https:\/\/api\.runpod\.ai\/v2\/[a-z0-9-]+\/openai\/v1$/.test(endpoint)||!opts.token||!opts.model)throw Error("Invalid RunPod Serverless configuration");
 return {
 async provision(session,signal){signal.throwIfAborted();return {id:session,endpoint};},
 async ready(resource,signal){
 if(resource.endpoint!==endpoint)throw Error("Unexpected RunPod endpoint");
 const r=await request(endpoint+"/models",{signal,redirect:"error",headers:{authorization:"Bearer "+opts.token}});
 if(!r.ok)return false;
 const data=await r.json();
 return Array.isArray(data.data)&&data.data.some((m:{id:string})=>m.id===opts.model);
 },
 async destroy(){/* Managed endpoint; no Pod creation or deletion. */}
 };
}
