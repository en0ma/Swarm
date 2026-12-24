import {installationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
function required(name:string){const value=process.env[name];if(!value)throw Error("Missing "+name);return value;}
const credential=await installationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:1508872411});
try{
 const api=githubApi("en0ma/swarm-canary",credential.token);
 const repo=await api("GET","");
 if(repo.id!==1508872411||repo.private!==false||repo.default_branch!=="main")throw Error("Canary identity mismatch");
 const ref=await api("GET","/git/ref/heads/main");
 if(!/^[a-f0-9]{40}$/.test(ref.object.sha))throw Error("Missing canary base commit");
 console.log("Canary GitHub App authentication and base reference verified");
}finally{
 const response=await fetch("https://api.github.com/installation/token",{method:"DELETE",headers:{authorization:"Bearer "+credential.token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
 if(response.status!==204)throw Error("Installation token revocation failed");
}
