export function semaphore(limit:number){
 if(!Number.isSafeInteger(limit)||limit<1)throw Error("Invalid semaphore limit");
 let active=0;
 const waiting:Array<()=>void>=[];
 async function run<T>(fn:()=>Promise<T>,signal?:AbortSignal):Promise<T>{
 signal?.throwIfAborted();
 await new Promise<void>((resolve,reject)=>{
 const admit=()=>{signal?.removeEventListener("abort",abort);active++;resolve();};
 const abort=()=>{const i=waiting.indexOf(admit);if(i>=0){waiting.splice(i,1);reject(signal!.reason);}};
 if(active<limit)admit();else{waiting.push(admit);signal?.addEventListener("abort",abort,{once:true});}
 });
 try{signal?.throwIfAborted();return await fn();}
 finally{active--;waiting.shift()?.();}
 }
 return {run,usage:()=>({active,waiting:waiting.length})};
}
