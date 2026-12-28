import {gateway} from "../src/runtime/gateway.ts";
import {relay} from "../src/runtime/relay.ts";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {runProcess} from "../src/runtime/process.ts";
import {pool} from "../src/kernel.ts";
import {performance} from "node:perf_hooks";
const slots=Number(process.argv[2]);if(![1,2,3].includes(slots))throw Error("Invalid slots");
const counts=new Map<number,number>();
const g=await gateway({endpoint:"https://example.invalid/v1",key:"fake",model:"swarm",maxRequests:6,maxTokens:49152,maxConcurrent:slots},async(_url,init)=>{
 await new Promise(r=>setTimeout(r,100));
 const input=JSON.parse(String(init?.body));
 const agent=Number(JSON.stringify(input.messages).match(/SWARM_AGENT_([123])/)?.[1]);
 if(!agent)throw Error("Missing agent marker");
 const calls=(counts.get(agent)??0)+1;counts.set(agent,calls);
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:"hello.txt",content:"hello swarm "+agent+"\n"})}}]}:{role:"assistant",content:"Completed."};

 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 return new Response("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
});
async function smoke(agent:number){
 const dir=await mkdtemp(join(tmpdir(),"swarm-pi-"));
 const socket=join(dir,"inference.sock");
 const server=await relay(socket,g.url,g.token);
 try{
 const r=await runProcess("docker",["run","--rm","--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--user",process.getuid!()+":"+process.getgid!(),"--tmpfs","/tmp:rw,nosuid,nodev,size=256m","--mount","type=bind,src="+dir+",dst=/workspace","--mount","type=bind,src="+socket+",dst=/inference.sock,readonly","swarm-worker:validation","SWARM_AGENT_"+agent+": Create hello.txt containing hello swarm"],{cwd:dir,env:{PATH:process.env.PATH??"/usr/bin:/bin"},timeoutMs:60000});
 if(r.code!==0)throw Error("Pi exited "+r.code+": "+r.output);
 if((counts.get(agent)??0)!==2||await readFile(join(dir,"hello.txt"),"utf8")!=="hello swarm "+agent+"\n")throw Error("Pi did not complete simulated tool call");
 console.log("Pi simulated coding task passed: "+agent);
}finally{await server.close();await rm(dir,{recursive:true,force:true});}

}
try{
const start=performance.now();await pool([1,2,3],slots,smoke);
if(g.usage().requests!==6)throw Error("Unexpected shared gateway usage");
console.log("Agent benchmark: "+JSON.stringify({slots,elapsedMs:Math.round(performance.now()-start),tasks:3,simulatedDelayMs:100,usage:g.usage()}));
}finally{await g.close();}
