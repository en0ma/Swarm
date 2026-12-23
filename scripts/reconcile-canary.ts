import {installationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import {queue} from "../src/github/queue.ts";
function required(n:string){const v=process.env[n];if(!v)throw Error("Missing "+n);return v;}
if(required("GITHUB_REPOSITORY")!=="en0ma/Swarm")throw Error("Wrong control repository");
const q=queue("en0ma/Swarm",required("GITHUB_TOKEN"),new Set(["en0ma"]));
const credential=await installationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:1508872411});
try{
 const api=githubApi("en0ma/swarm-canary",credential.token);
 const repo=await api("GET","");
 if(repo.id!==1508872411)throw Error("Wrong canary");
 const job=(await q.list()).find(j=>j.id===2&&j.project==="canary");
 if(!job||!["running","review","done"].includes(job.state))throw Error("Canary issue not staged for reconciliation");
 const result=await observeInterrupted(api,"en0ma",2,"main");
 if(!["review","done"].includes(result.state)||result.url!=="https://github.com/en0ma/swarm-canary/pull/1")throw Error("Unexpected canary deliverable");
 if(job.state!==result.state){
 if(job.state==="done")throw Error("Completed task changed");
 await q.comment(2,"Verified deterministic canary deliverable: "+result.url);
 await q.transition(2,job.state,result.state);
 }
 console.log("Canary issue reconciled: "+result.state);
}finally{
 const r=await fetch("https://api.github.com/installation/token",{method:"DELETE",headers:{authorization:"Bearer "+credential.token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 if(r.status!==204)throw Error("Token revocation failed");
}
