export function leaseMetadata(labels:string[]){
 const attempts=labels.filter(l=>l.startsWith("swarm:attempt:"));
 const leases=labels.filter(l=>l.startsWith("swarm:lease:"));
 if(attempts.length>1||leases.length>1)throw Error("Ambiguous lease metadata");
 const parse=(label:string|undefined,prefix:string)=>{
 if(!label)return 0;
 const value=label.slice(prefix.length);
 if(!/^[1-9][0-9]*$/.test(value)||!Number.isSafeInteger(Number(value)))throw Error("Invalid lease metadata");
 return Number(value);
 };
 return {attempts:parse(attempts[0],"swarm:attempt:"),leaseUntil:parse(leases[0],"swarm:lease:")};
}
export function nextLease(labels:string[],now:number,maxAttempts=3){
 const current=leaseMetadata(labels);
 if(current.attempts>=maxAttempts||current.leaseUntil>now)throw Error("Attempt limit or active lease");
 return ["swarm:attempt:"+(current.attempts+1),"swarm:lease:"+(now+20*60000)];
}
