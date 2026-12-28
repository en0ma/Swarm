import {workerProxy} from "./worker-proxy.ts";
import {writeFile,mkdir} from "node:fs/promises";
import {runProcess} from "./process.ts";
const prompt=process.argv[2];
if(!prompt)throw Error("Missing task prompt");
const proxy=await workerProxy("/inference.sock");
try{
 await mkdir("/tmp/pi",{recursive:true});
 await writeFile("/tmp/pi/models.json",JSON.stringify({providers:{swarm:{baseUrl:proxy.url,api:"openai-completions",apiKey:"SWARM_LOCAL_KEY",models:[{id:"swarm",name:"Swarm",reasoning:false,input:["text"],cost:{input:0,output:0,cacheRead:0,cacheWrite:0},contextWindow:16384,maxTokens:4096}]}}}));
 const result=await runProcess("pi",["--mode","json","--no-session","--provider","swarm","--model","swarm","--",prompt],{cwd:"/workspace",env:{PATH:process.env.PATH??"/usr/local/bin:/usr/bin:/bin",HOME:"/tmp",PI_CODING_AGENT_DIR:"/tmp/pi",SWARM_LOCAL_KEY:"local-only"},timeoutMs:600000});
 process.exitCode=result.code;
}finally{await proxy.close();}
