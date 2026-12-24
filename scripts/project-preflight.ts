import {projects} from "../src/projects.ts";
import {withInstallationToken} from "../src/github/app.ts";
import {githubApi} from "../src/publisher/github.ts";
function required(n:string){const v=process.env[n];if(!v)throw Error("Missing "+n);return v;}
const registry=await projects("projects");
const id=process.argv[2];
if(id&&!registry.has(id))throw Error("Unknown project");
if(!registry.size)throw Error("No registered projects");
for(const p of registry.values()){
 if(id&&p.id!==id)continue;
 await withInstallationToken({appId:required("SWARM_APP_ID"),privateKey:required("SWARM_APP_KEY"),installationId:Number(required("SWARM_INSTALLATION_ID")),repositoryId:p.repositoryId},async token=>{
 const api=githubApi(p.repository,token);
 const repo=await api("GET","");
 if(repo.id!==p.repositoryId||repo.full_name?.toLowerCase()!==p.repository.toLowerCase()||repo.private!==false||repo.archived||repo.disabled)throw Error("Unsupported repository identity: "+p.id);
 const ref=await api("GET","/git/ref/heads/"+p.branch.split("/").map(encodeURIComponent).join("/"));
 if(!/^[a-f0-9]{40}$/.test(ref.object?.sha??""))throw Error("Invalid base ref: "+p.id);
 console.log(JSON.stringify({project:p.id,repository:p.repository,branch:p.branch,baseSha:ref.object.sha,maxAgents:p.maxAgents}));
 });
}
