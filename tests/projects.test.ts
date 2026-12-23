import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {projects} from "../src/projects.ts";
test("registry excludes examples and rejects shell-string verification",async()=>{const dir=await mkdtemp(join(tmpdir(),"registry-"));try{await writeFile(join(dir,"example.json"),"{}");assert.equal((await projects(dir)).size,0);const p={id:"demo",repository:"en0ma/demo",branch:"main",repositoryId:1,autoMerge:false,verify:[["npm","test"]]};await writeFile(join(dir,"demo.json"),JSON.stringify(p));assert.equal((await projects(dir)).get("demo")?.repositoryId,1);await writeFile(join(dir,"demo.json"),JSON.stringify({...p,verify:["npm test"]}));await assert.rejects(projects(dir),/Invalid project/);}finally{await rm(dir,{recursive:true,force:true});}});
