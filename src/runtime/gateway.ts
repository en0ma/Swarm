import {createServer} from "node:http";
import {randomBytes} from "node:crypto";
export async function gateway(opts:{endpoint:string;key:string;model:string;maxRequests:number;maxTokens:number;maxConcurrent:number;signal?:AbortSignal},request:typeof fetch=fetch) {
 const url=new URL(opts.endpoint.replace(/\/$/,"")+"/chat/completions");
 if(url.protocol!=="https:") throw Error("HTTPS endpoint required");
 const token=randomBytes(32).toString("hex");
 let requests=0,active=0,reserved=0;
 const server=createServer(async(req,res)=>{
  const reply=(status:number,body:unknown)=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(body));};
  if(req.headers.authorization!=="Bearer "+token) return reply(401,{error:"Unauthorized"});
  if(req.method!=="POST"||req.url!=="/v1/chat/completions") return reply(404,{error:"Unsupported route"});
  if(opts.signal?.aborted)return reply(429,{error:"Session expired"});
  if(active>=opts.maxConcurrent) return reply(429,{error:"Concurrency limit"});
  active++;
  try{
   let body="";for await(const chunk of req){body+=chunk;if(body.length>1000000) return reply(413,{error:"Request too large"});}
   const input=JSON.parse(body);
   const n=input.max_tokens??input.max_completion_tokens??2048;
   if(!Number.isSafeInteger(n)||n<1||n>8192||input.n>1||requests>=opts.maxRequests||reserved+n>opts.maxTokens) return reply(429,{error:"Budget limit"});
   if(opts.signal?.aborted)return reply(429,{error:"Session expired"});
   requests++;reserved+=n;
   const upstream=await request(url,{method:"POST",redirect:"error",headers:{authorization:"Bearer "+opts.key,"content-type":"application/json"},body:JSON.stringify({...input,model:opts.model,max_tokens:n,max_completion_tokens:undefined,n:1}),signal:AbortSignal.any([AbortSignal.timeout(120000),...(opts.signal?[opts.signal]:[])])});
   res.writeHead(upstream.status,{"content-type":upstream.headers.get("content-type")??"application/json"});
   if(upstream.body) for await(const chunk of upstream.body) res.write(chunk);
   res.end();
  }catch{if(!res.headersSent) reply(502,{error:"Inference request failed"});else res.end();}
  finally{active--;}
 });
 await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const address=server.address();if(!address||typeof address==="string") throw Error("Invalid address");
 return {url:"http://127.0.0.1:"+address.port+"/v1",token,usage:()=>({requests,reserved,active}),close:()=>new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
