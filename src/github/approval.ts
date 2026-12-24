import {createHash} from "node:crypto";
export function approvalFingerprint(issue:{number:number;title:string;body:string|null;user?:{login?:string}}){
 return createHash("sha256").update(JSON.stringify([issue.number,issue.user?.login?.toLowerCase()??"",issue.title,issue.body??""])).digest("hex");
}
export function approvalLabel(issue:Parameters<typeof approvalFingerprint>[0]){
 return "swarm:approved:"+approvalFingerprint(issue).slice(0,24);
}
export function approved(issue:Parameters<typeof approvalFingerprint>[0],labels:string[]){
 const approvals=labels.filter(l=>l.startsWith("swarm:approved:"));
 return approvals.length===1&&approvals[0]===approvalLabel(issue);
}
