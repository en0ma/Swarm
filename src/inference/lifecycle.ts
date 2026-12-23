export type RemoteResource={id:string;endpoint:string};
export interface Provider {
 provision(sessionId:string,signal:AbortSignal):Promise<RemoteResource>;
 ready(resource:RemoteResource,signal:AbortSignal):Promise<boolean>;
 destroy(sessionId:string):Promise<void>;
}
export async function withInference<T>(provider:Provider,opts:{sessionId:string;startupMs:number;runtimeMs:number;pollMs?:number},run:(resource:RemoteResource,signal:AbortSignal)=>Promise<T>):Promise<T>{
 if(!/^[a-zA-Z0-9-]{1,64}$/.test(opts.sessionId)||![opts.startupMs,opts.runtimeMs,opts.pollMs??2000].every(n=>Number.isSafeInteger(n)&&n>0))throw Error("Invalid lifecycle configuration");
 try{
 const startup=AbortSignal.timeout(opts.startupMs);
 const resource=await provider.provision(opts.sessionId,startup);
 const url=new URL(resource.endpoint);
 if(url.protocol!=="https:"||url.username||url.password)throw Error("Unsafe inference endpoint");
 while(!await provider.ready(resource,startup)){
 startup.throwIfAborted();
 await new Promise<void>((resolve,reject)=>{
 const abort=()=>{clearTimeout(timer);reject(startup.reason);};
 const timer=setTimeout(()=>{startup.removeEventListener("abort",abort);resolve();},opts.pollMs??2000);
 startup.addEventListener("abort",abort,{once:true});
 });
 }
 startup.throwIfAborted();
 const runtime=AbortSignal.timeout(opts.runtimeMs);
 return await run(resource,runtime);
 }finally{
 // Cleanup by session identity even when provisioning response was lost.
 await provider.destroy(opts.sessionId);
 }
}
