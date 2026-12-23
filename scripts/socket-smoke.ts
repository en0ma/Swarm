import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {gateway} from "../src/runtime/gateway.ts";
import {relay} from "../src/runtime/relay.ts";
import {runProcess} from "../src/runtime/process.ts";
const dir=await mkdtemp(join(tmpdir(),"swarm-docker-"));
const socket=join(dir,"relay.sock");
const g=await gateway({endpoint:"https://example.invalid/v1",key:"unused",model:"test",maxRequests:0,maxTokens:0,maxConcurrent:1});
try{
 const r=await relay(socket,g.url,g.token);
 try{
 const script='import {workerProxy} from "/opt/swarm/worker-proxy.ts"; const p=await workerProxy("/inference.sock"); try { const r=await fetch(p.url+"/chat/completions",{method:"POST",body:"{}"}); if(r.status!==429)throw Error("Unexpected status "+r.status); if(Object.keys((await import("node:os")).networkInterfaces()).some(k=>k!=="lo"))throw Error("Unexpected network interface"); console.log("Isolated socket budget test passed"); } finally {await p.close();}';
 const result=await runProcess("docker",["run","--rm","--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--user",process.getuid!()+":"+process.getgid!(),"--mount","type=bind,src="+socket+",dst=/inference.sock,readonly","--entrypoint","node","swarm-worker:validation","--input-type=module","-e",script],{cwd:dir,env:{PATH:process.env.PATH??"/usr/bin:/bin"},timeoutMs:30000});
 console.log(result.output);if(result.code!==0)throw Error("Socket smoke failed");
 }finally{await r.close();}
}finally{await g.close();await rm(dir,{recursive:true,force:true});}
