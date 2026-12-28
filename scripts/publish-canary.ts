import {writeFile} from "node:fs/promises";
import {installationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
import {workspace} from "../src/runtime/workspace.ts";
import {worker} from "../src/runtime/worker.ts";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import {join} from "node:path";
import {readFile,readdir} from "node:fs/promises";
function required(name:string){const v=process.env[name];if(!v)throw Error("Missing "+name);return v;}
if(process.env.SWARM_PUBLISH_CANARY!=="yes")throw Error("Explicit canary authorization required");
const credential=await installationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:1508872411});
try{
 const api=githubApi("en0ma/swarm-canary",credential.token);
 const identity=await api("GET","");
 if(identity.id!==1508872411||identity.private!==false||identity.default_branch!=="main")throw Error("Canary identity mismatch");
 const existing=await observeInterrupted(api,"en0ma",2,"main");
 if(existing.state==="review"||existing.state==="done"){console.log("Existing canary PR: "+existing.url); }
 else {
 const result=await worker({id:2,project:"canary",dependsOn:[],priority:100,state:"running",attempts:0,prompt:"Deterministic publisher canary"},{repository:"en0ma/swarm-canary",branch:"main",verify:[]},{
 checkout:workspace,api,
 agent:async({checkout})=>{await writeFile(join(checkout,"hello.txt"),"hello swarm\n",{flag:"wx"});},
 verify:async checkout=>await readFile(join(checkout,"hello.txt"),"utf8")==="hello swarm\n"&&(await readdir(checkout)).sort().join(",")==="README.md,hello.txt"
 });
 console.log("Canary draft PR: "+result.url);
 }
}finally{
 const r=await fetch("https://api.github.com/installation/token",{method:"DELETE",headers:{authorization:"Bearer "+credential.token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 if(r.status!==204)throw Error("Token revocation failed");
}
