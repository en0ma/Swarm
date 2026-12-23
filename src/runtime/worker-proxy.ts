import {createServer,request} from "node:http";
export async function workerProxy(socket:string){
 const server=createServer((req,res)=>{
 if(req.method!=="POST"||req.url!=="/v1/chat/completions"){res.writeHead(404);res.end();return;}
 const upstream=request({socketPath:socket,path:req.url,method:"POST",headers:{"content-type":"application/json"}},r=>{res.writeHead(r.statusCode??502,{"content-type":r.headers["content-type"]??"application/json"});r.pipe(res);});
 upstream.setTimeout(130000,()=>upstream.destroy());
 upstream.on("error",()=>{if(!res.headersSent)res.writeHead(502);res.end();});
 res.on("close",()=>upstream.destroy());req.pipe(upstream);
 });
 await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const addr=server.address();if(!addr||typeof addr==="string")throw Error("Invalid address");
 return {url:"http://127.0.0.1:"+addr.port+"/v1",close:()=>new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
