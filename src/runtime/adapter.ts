export interface AgentTask {id:number;prompt:string;workspace:string;timeoutMs:number}
export interface AgentResult {exitCode:number;summary:string}
export interface AgentAdapter {run(task:AgentTask):Promise<AgentResult>}
