import {createServer,request} from "node:http";
import {chmod} from "node:fs/promises";
// Host-side Unix socket relay. Only the socket is mounted into a worker.
// Worker must provide its own loopback HTTP-to-Unix-socket client.
export async function relay(socket:string,endpoint:string,token:string){
 const url=new URL(endpoint+"/chat/completions");
 if(url.protocol!=="http:"||url.hostname!=="127.0.0.1")throw Error("Loopback gateway required");
 const server=createServer((req,res)=>{
 if(req.method!=="POST"||req.url!=="/v1/chat/completions"){res.writeHead(404);res.end();return;}
 const upstream=request(url,{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"}},r=>{res.writeHead(r.statusCode??502,{"content-type":r.headers["content-type"]??"application/json"});r.pipe(res);});
 upstream.setTimeout(130000,()=>upstream.destroy());
 upstream.on("error",()=>{if(!res.headersSent)res.writeHead(502);res.end();});
 res.on("close",()=>upstream.destroy());
 req.pipe(upstream);
 });
 await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(socket,resolve);});
 await chmod(socket,0o600);
 return {close:()=>new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
