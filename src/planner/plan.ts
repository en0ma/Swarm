export type PlanTask={key:string;title:string;prompt:string;dependsOn:string[];priority:number};
export type Plan={project:string;goal:string;tasks:PlanTask[]};
export function validatePlan(input:unknown,registered:ReadonlySet<string>):Plan{
 if(!input||typeof input!=="object")throw Error("Invalid plan");
 const p=input as Plan;
 const validText=(v:unknown,max:number)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
 if(!registered.has(p.project)||!validText(p.goal,4000)||!Array.isArray(p.tasks)||p.tasks.length<1||p.tasks.length>20)throw Error("Invalid plan envelope");
 const keys=new Set<string>();
 for(const t of p.tasks){
 if(!t||typeof t.key!=="string"||!/^[a-z][a-z0-9-]{0,39}$/.test(t.key)||keys.has(t.key)||!validText(t.title,120)||!validText(t.prompt,8000)||!Array.isArray(t.dependsOn)||!Number.isSafeInteger(t.priority)||t.priority<0||t.priority>100)throw Error("Invalid task");
 if(t.prompt.includes("<!-- swarm-task")||t.title.includes("\n"))throw Error("Invalid task text");
 keys.add(t.key);
 }
 const pending=new Map(p.tasks.map(t=>[t.key,t]));const sorted:PlanTask[]=[];
 for(const t of p.tasks)if(new Set(t.dependsOn).size!==t.dependsOn.length||t.dependsOn.some(d=>!keys.has(d)||d===t.key))throw Error("Invalid dependency");
 while(pending.size){const ready=[...pending.values()].filter(t=>t.dependsOn.every(d=>!pending.has(d))).sort((a,b)=>b.priority-a.priority||a.key.localeCompare(b.key));if(!ready.length)throw Error("Cyclic plan");for(const t of ready){sorted.push(t);pending.delete(t.key);}}
 return {project:p.project,goal:p.goal,tasks:sorted.map(t=>({key:t.key,title:t.title,prompt:t.prompt,dependsOn:[...t.dependsOn],priority:t.priority}))};
}
export function issueBody(project:string,task:PlanTask,issued:ReadonlyMap<string,number>){
 const dependsOn=task.dependsOn.map(d=>{const id=issued.get(d);if(!Number.isSafeInteger(id)||id!<=0)throw Error("Dependency not published");return id;});
 return "<!-- swarm-task\n"+JSON.stringify({project,dependsOn,priority:task.priority})+"\n-->\n"+task.prompt;
}
