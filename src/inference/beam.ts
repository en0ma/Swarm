import type {Provider} from "./lifecycle.ts";
export function beam(opts:{endpoint:string;token:string;model:string},request:typeof fetch=fetch):Provider{
 const url=new URL(opts.endpoint);
 if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.port||!(url.hostname==="app.beam.cloud"||url.hostname.endsWith(".app.beam.cloud"))||!opts.token||!opts.model)throw Error("Invalid Beam endpoint configuration");
 const endpoint=url.href.replace(/\/$/,"");
 return {
 async provision(session,signal){signal.throwIfAborted();return {id:session,endpoint};},
 async ready(resource,signal){
 if(resource.endpoint!==endpoint)throw Error("Unexpected Beam endpoint");
 const r=await request(endpoint+"/models",{signal,redirect:"error",headers:{authorization:"Bearer "+opts.token}});
 if(!r.ok)return false;
 const data=await r.json();
 return Array.isArray(data.data)&&data.data.some((m:{id:string})=>m.id===opts.model);
 },
 async destroy(){/* Externally managed deployment; idle scale-down is provider-owned. */}
 };
}
