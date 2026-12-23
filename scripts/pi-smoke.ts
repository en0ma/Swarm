import {createServer} from "node:http";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {runProcess} from "../src/runtime/process.ts";
async function smoke(agent:number){
const dir=await mkdtemp(join(tmpdir(),"swarm-pi-"));
const socket=join(dir,"inference.sock");
let calls=0;
const server=createServer(async(req,res)=>{
 let body="";for await(const chunk of req)body+=chunk;
 if(req.url!=="/v1/chat/completions"){res.writeHead(404).end();return;}
 const input=JSON.parse(body);calls++;
 const delta=calls===1?{role:"assistant",tool_calls:[{index:0,id:"call_write",type:"function",function:{name:"write",arguments:JSON.stringify({path:"hello.txt",content:"hello swarm "+agent+"\n"})}}]}:{role:"assistant",content:"Completed."};
 res.writeHead(200,{"content-type":"text/event-stream"});
 const chunk=(d:unknown,finish:string|null)=>({id:"mock-"+calls,object:"chat.completion.chunk",created:1,model:input.model,choices:[{index:0,delta:d,finish_reason:finish}]});
 res.end("data: "+JSON.stringify(chunk(delta,null))+"\n\ndata: "+JSON.stringify(chunk({},calls===1?"tool_calls":"stop"))+"\n\ndata: [DONE]\n\n");
});
try{
 await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(socket,resolve);});
 const r=await runProcess("docker",["run","--rm","--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--user",process.getuid!()+":"+process.getgid!(),"--tmpfs","/tmp:rw,nosuid,nodev,size=256m","--mount","type=bind,src="+dir+",dst=/workspace","--mount","type=bind,src="+socket+",dst=/inference.sock,readonly","swarm-worker:validation","Create hello.txt containing hello swarm"],{cwd:dir,env:{PATH:process.env.PATH??"/usr/bin:/bin"},timeoutMs:60000});
 if(r.code!==0)throw Error("Pi exited "+r.code+": "+r.output);
 if(calls<2||await readFile(join(dir,"hello.txt"),"utf8")!=="hello swarm "+agent+"\n")throw Error("Pi did not complete simulated tool call");
 console.log("Pi simulated coding task passed: "+agent);
}finally{await new Promise<void>(resolve=>server.close(()=>resolve()));await rm(dir,{recursive:true,force:true});}

}
const results=await Promise.allSettled([1,2,3].map(smoke));
for(const result of results)if(result.status==="rejected")throw result.reason;
console.log("Three concurrent isolated Pi tasks passed");
