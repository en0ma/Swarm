export type OwnedResource={id:string;name:string;createdAt:string};
export function expiredResources(resources:OwnedResource[],opts:{namespace:string;now:number;maxAgeMs:number;activeSessions:ReadonlySet<string>}){
 if(!/^[a-z0-9-]{1,32}$/.test(opts.namespace)||!Number.isSafeInteger(opts.now)||!Number.isSafeInteger(opts.maxAgeMs)||opts.maxAgeMs<=0)throw Error("Invalid orphan policy");
 const prefix="swarm-"+opts.namespace+"-";
 return resources.filter(r=>{
 if(!r.name.startsWith(prefix))return false;
 const session=r.name.slice(prefix.length);
 if(!/^[a-zA-Z0-9-]{1,64}$/.test(session)||opts.activeSessions.has(session))return false;
 const created=Date.parse(r.createdAt);
 if(!Number.isFinite(created)||created>opts.now)throw Error("Uncertain resource age");
 return opts.now-created>=opts.maxAgeMs;
 });
}
