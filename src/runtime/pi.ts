import type {AgentAdapter,AgentTask,AgentResult} from "./adapter.ts";
import {runProcess} from "./process.ts";
export class PiAdapter implements AgentAdapter {
 readonly executable:string;
 readonly model:string;
 readonly home:string;
 readonly token:string;
 readonly endpoint:string;
 constructor(opts:{executable:string;model:string;home:string;token:string;endpoint:string}){
 this.executable=opts.executable;this.model=opts.model;this.home=opts.home;this.token=opts.token;this.endpoint=opts.endpoint;
 }
 async run(task:AgentTask):Promise<AgentResult>{
 // Experimental adapter: invoke only inside an externally isolated worker.
 const result=await runProcess(this.executable,["--mode","json","--no-session","--provider","swarm","--model",this.model,"--",task.prompt],{cwd:task.workspace,env:{PATH:"/usr/local/bin:/usr/bin:/bin",HOME:this.home,PI_CODING_AGENT_DIR:this.home+"/.pi/agent",SWARM_INFERENCE_TOKEN:this.token,SWARM_INFERENCE_URL:this.endpoint},timeoutMs:task.timeoutMs});
 return {exitCode:result.code,summary:result.output};
 }
}
