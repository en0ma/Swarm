import {validatePlan,type Plan} from "./plan.ts";
export async function propose(goal:string,project:string,registered:ReadonlySet<string>,complete:(messages:{role:string;content:string}[])=>Promise<string>):Promise<Plan>{
 if(!registered.has(project)||typeof goal!=="string"||!goal.trim()||goal.length>4000)throw Error("Invalid planning request");
 const raw=await complete([{role:"system",content:"Return only JSON with project, goal, tasks. Each task has key, title, prompt, dependsOn (array of task keys), priority (integer 0-100). Maximum 20 tasks. Do not request credentials, deployment, or automatic merging."},{role:"user",content:JSON.stringify({project,goal})}]);
 if(typeof raw!=="string"||raw.length>200000)throw Error("Invalid model response");
 const plan=validatePlan(JSON.parse(raw),registered);
 if(plan.project!==project||plan.goal!==goal)throw Error("Plan scope changed");
 return plan;
}
