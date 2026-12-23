import {test} from "node:test";
import assert from "node:assert/strict";
import {execute} from "../src/runtime/execute.ts";
const task={id:1,prompt:"test",workspace:"/tmp",timeoutMs:1000};
test("failed verification never publishes",async()=>{const r=await execute(task,{run:async()=>({exitCode:0,summary:""})},async()=>false,async()=>{throw Error("must not publish");});assert.equal(r.state,"failed");});
test("successful task enters review",async()=>{const r=await execute(task,{run:async()=>({exitCode:0,summary:""})},async()=>true,async()=>"pr:1");assert.deepEqual(r,{state:"review",deliverable:"pr:1"});});
