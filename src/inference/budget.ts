export function budgetWindow(opts:{budgetUsd:number;hourlyUsd:number;startupMs:number;cleanupMs:number;maxRuntimeMs:number;fixedUsd?:number}){
 const {budgetUsd,hourlyUsd,startupMs,cleanupMs,maxRuntimeMs,fixedUsd=0}=opts;
 if(![budgetUsd,hourlyUsd,startupMs,cleanupMs,maxRuntimeMs,fixedUsd].every(Number.isFinite)||budgetUsd<=0||hourlyUsd<=0||startupMs<0||cleanupMs<0||maxRuntimeMs<=0||fixedUsd<0)throw Error("Invalid budget");
 const available=Math.floor((budgetUsd-fixedUsd)/hourlyUsd*3600000)-startupMs-cleanupMs;
 const runtimeMs=Math.min(maxRuntimeMs,available);
 if(runtimeMs<=0)throw Error("Insufficient session budget");
 return {runtimeMs,estimatedMaximumUsd:fixedUsd+hourlyUsd*(startupMs+runtimeMs+cleanupMs)/3600000};
}
