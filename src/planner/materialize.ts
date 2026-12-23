import {validatePlan,issueBody} from "./plan.ts";
import {createHash} from "node:crypto";
export type PlannedIssue={number:number;title:string;body:string;author:string};
export async function materialize(input:unknown,opts:{registered:ReadonlySet<string>;author:string;list:()=>Promise<PlannedIssue[]>;create:(title:string,body:string)=>Promise<PlannedIssue>}){
 const plan=validatePlan(input,opts.registered);
 const digest=createHash("sha256").update(JSON.stringify(plan)).digest("hex");
 const issued=new Map<string,number>();
 for(const task of plan.tasks){
 const marker="<!-- swarm-plan:"+digest+":"+task.key+" -->";
 const body=issueBody(plan.project,task,issued)+"\n"+marker;
 const existing=(await opts.list()).filter(i=>i.body.split("\n").includes(marker));
 if(existing.length>1)throw Error("Duplicate plan issue");
 const issue=existing[0]??await opts.create(task.title,body);
 if(issue.author.toLowerCase()!==opts.author.toLowerCase()||issue.title!==task.title||issue.body!==body||!Number.isSafeInteger(issue.number)||issue.number<=0||[...issued.values()].includes(issue.number))throw Error("Plan issue mismatch");
 issued.set(task.key,issue.number);
 }
 return {digest,issued};
}
