import {test} from "node:test";
import assert from "node:assert/strict";
import {observeInterrupted} from "../src/kernel/recover-session.ts";
import type {Api} from "../src/publisher/github.ts";
const url="https://github.com/en0ma/demo/pull/7";
test("recovery recognizes open and merged deliverables",async()=>{
 for(const [pr,state] of [[{state:"open",html_url:url},"review"],[{state:"closed",merged_at:"2026-01-01",html_url:url},"done"]] as const){
 const api:Api=async(method,path)=>{assert.equal(method,"GET");assert.match(path,/head=en0ma%3Aswarm%2Ftask-42/);return [pr];};
 assert.deepEqual(await observeInterrupted(api,"en0ma",42,"main"),{state,url});
 }
});
test("recovery blocks missing or orphaned branches without retry",async()=>{
 for(const exists of [true,false]){
 const api:Api=async(_,path)=>{if(path.startsWith("/pulls?"))return [];if(exists)return {object:{sha:"a".repeat(40)}};throw Object.assign(Error("missing"),{status:404});};
 assert.deepEqual(await observeInterrupted(api,"en0ma",42,"main"),{state:"blocked"});
 }
});
test("recovery fails closed on ambiguous PR history or API outage",async()=>{
 await assert.rejects(observeInterrupted(async()=>[{},{}],"en0ma",42,"main"),/Ambiguous/);
 await assert.rejects(observeInterrupted(async(_,path)=>{if(path.startsWith("/pulls?"))return [];throw Object.assign(Error("outage"),{status:503});},"en0ma",42,"main"),/outage/);
});
