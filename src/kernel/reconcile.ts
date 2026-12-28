export type Observation={issue:number;state:string;branch:boolean;pr:"none"|"open"|"merged"|"closed";leaseExpiresAt?:number;attempts:number};
export function reconcile(o:Observation,now:number,maxAttempts:number){
 if(o.pr==="merged")return "done";
 if(o.pr==="open")return "review";
 if(o.pr==="closed"||o.branch)return "blocked";
 if(o.state==="running"&&(o.leaseExpiresAt===undefined||o.leaseExpiresAt<=now))return o.attempts>=maxAttempts?"failed":"ready";
 return o.state;
}
