import {queue} from "../src/github/queue.ts";
import {approvalFingerprint} from "../src/github/approval.ts";
import {session} from "../src/kernel/session.ts";
const token=process.env.GITHUB_TOKEN;
if(!token||process.env.GITHUB_REPOSITORY!=="en0ma/Swarm")throw Error("Invalid control configuration");
const q=queue("en0ma/Swarm",token,new Set(["en0ma"]));
const body="<!-- swarm-task\n{\"project\":\"canary\",\"dependsOn\":[],\"priority\":100}\n-->\nDeterministic queue admission test only. Create no repository files, make no inference requests, and publish no PR. Verify approval and lease transitions, then block the task pending operator review.";
const fingerprint=approvalFingerprint({number:3,title:"Canary: validate approved queue admission",body,user:{login:"en0ma"}});
const job=async()=>{const j=(await q.list()).find(j=>j.id===3);if(!j||j.fingerprint!==fingerprint)throw Error("Canary content changed");return j;};
const initial=await job();
if(initial.state==="blocked"&&initial.attempts===1){console.log("Queue canary already completed");}
else{
 if(initial.state!=="ready"||initial.attempts!==0)throw Error("Canary not approved or requires recovery");
 let invoked=false;
 await session({...q,list:async()=>[await job()]},{maxAgents:1,deadline:Date.now()+60000,projects:new Set(["canary"]),worker:async j=>{
 if(j.id!==3)throw Error("Unexpected task");
 const active=await job();
 if(active.state!=="running"||active.attempts!==1||!active.leaseUntil||active.leaseUntil<=Date.now())throw Error("Lease not persisted");
 invoked=true;
 await q.comment(3,"Approval and durable lease verified. No inference or publishing performed.");
 throw Error("Intentional canary stop");
 }});
 const final=await job();
 if(!invoked||final.state!=="blocked"||final.attempts!==1||final.leaseUntil)throw Error("Queue canary failed");
 console.log("Live approval, admission, lease and blocked transition verified");
}
