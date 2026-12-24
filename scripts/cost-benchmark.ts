import assert from "node:assert/strict";
import {budgetWindow} from "../src/inference/budget.ts";
const results=[];
for(const hourlyUsd of [.25,.5,1,2,4]){
 for(const budgetUsd of [.1,.25,.5]){
 try{
 const r=budgetWindow({budgetUsd,hourlyUsd,startupMs:120000,cleanupMs:60000,maxRuntimeMs:900000});
 assert.ok(r.estimatedMaximumUsd<=budgetUsd+1e-9);
 results.push({hourlyUsd,budgetUsd,runtimeSeconds:Math.floor(r.runtimeMs/1000),estimatedUsd:Number(r.estimatedMaximumUsd.toFixed(6))});
 }catch(e){if(!(e instanceof Error)||e.message!=="Insufficient session budget")throw e;results.push({hourlyUsd,budgetUsd,admitted:false});}
 }
}
console.log("Cost benchmark: "+JSON.stringify({kind:"hypothetical-hourly-rates",startupSeconds:120,cleanupSeconds:60,maxRuntimeSeconds:900,results}));
