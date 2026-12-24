import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
export async function configurePi(home:string,endpoint:string,model:string){
 const dir=join(home,".pi","agent");
 await mkdir(dir,{recursive:true,mode:0o700});
 await writeFile(join(dir,"models.json"),JSON.stringify({providers:{swarm:{baseUrl:endpoint,api:"openai-completions",apiKey:"SWARM_INFERENCE_TOKEN",models:[{id:model,name:model,reasoning:false,input:["text"],cost:{input:0,output:0,cacheRead:0,cacheWrite:0},contextWindow:16384,maxTokens:4096}]}}}),{mode:0o600});
}
