import {test} from "node:test";
import assert from "node:assert/strict";
import {validatePlan,issueBody} from "../src/planner/plan.ts";
const task=(key:string,dependsOn:string[]=[])=>({key,title:key,prompt:"Implement "+key,dependsOn,priority:50});
const plan=(tasks:unknown[])=>({project:"demo",goal:"Build app",tasks});
const registered=new Set(["demo"]);
test("planner sorts dependencies before issue creation",()=>{const p=validatePlan(plan([task("ui",["api"]),task("api")]),registered);assert.deepEqual(p.tasks.map(t=>t.key),["api","ui"]);assert.match(issueBody("demo",p.tasks[1],new Map([["api",42]])),/"dependsOn":\[42\]/);});
test("planner rejects cycles, unknown dependencies and duplicate keys",()=>{for(const tasks of [[task("a",["b"]),task("b",["a"])],[task("a",["missing"])],[task("a"),task("a")]])assert.throws(()=>validatePlan(plan(tasks),registered));});
test("planner rejects unregistered projects and missing published dependencies",()=>{assert.throws(()=>validatePlan(plan([task("a")]),new Set()));assert.throws(()=>issueBody("demo",task("a",["b"]),new Map()));});
