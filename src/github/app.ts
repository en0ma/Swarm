import {createSign} from "node:crypto";
const b64=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
export function appJwt(appId:string,key:string,now=Math.floor(Date.now()/1000)){
 const data=b64({alg:"RS256",typ:"JWT"})+"."+b64({iat:now-60,exp:now+540,iss:appId});
 return data+"."+createSign("RSA-SHA256").update(data).sign(key,"base64url");
}
export async function installationToken(opts:{appId:string;privateKey:string;installationId:number;repositoryId:number}){
 if(!Number.isSafeInteger(opts.installationId)||opts.installationId<1||!Number.isSafeInteger(opts.repositoryId)||opts.repositoryId<1)throw Error("Invalid installation or repository ID");
 const r=await fetch("https://api.github.com/app/installations/"+opts.installationId+"/access_tokens",{method:"POST",redirect:"error",headers:{authorization:"Bearer "+appJwt(opts.appId,opts.privateKey),accept:"application/vnd.github+json","content-type":"application/json","X-GitHub-Api-Version":"2022-11-28"},body:JSON.stringify({repository_ids:[opts.repositoryId],permissions:{contents:"write",pull_requests:"write"}}),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Installation token request failed: "+r.status);
 const data=await r.json() as {token:string;expires_at:string};
 if(!data.token)throw Error("Missing installation token");
 return data;
}
