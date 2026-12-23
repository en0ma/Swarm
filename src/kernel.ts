export type Task = { id: number; project: string; dependsOn: number[]; state: string; priority: number };
export function ready(tasks: Task[]): Task[] {
  const byId = new Map(tasks.map(t => [t.id,t]));
  return tasks.filter(t => t.state === "ready" && t.dependsOn.every(id => byId.get(id)?.state === "done")).sort((a,b)=>b.priority-a.priority || a.id-b.id);
}
export function assertAcyclic(tasks: Task[]) {
  const byId = new Map(tasks.map(t=>[t.id,t]));
  const visiting = new Set<number>(), done = new Set<number>();
  function visit(id:number) {
    if(visiting.has(id)) throw new Error("Dependency cycle: "+id);
    if(done.has(id)) return;
    visiting.add(id);
    for(const dep of byId.get(id)?.dependsOn ?? []) visit(dep);
    visiting.delete(id); done.add(id);
  }
  for(const t of tasks) visit(t.id);
}
export async function pool<T>(items:T[], limit:number, run:(item:T)=>Promise<void>) {
  if(!Number.isInteger(limit)||limit<1) throw new Error("Invalid concurrency");
  let next=0;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while(next<items.length) { const item=items[next++]; await run(item); }
  }));
}
