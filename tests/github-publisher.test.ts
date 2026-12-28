import {test} from "node:test";
import assert from "node:assert/strict";
import {publish,type Api} from "../src/publisher/github.ts";
const sha="a".repeat(40);
const opts={issue:1,base:"main",baseSha:sha,changes:[{path:"src/a.ts",content:"export {}"}],title:"Test"};
test("publisher refuses stale base before writes",async()=>{const api:Api=async(method)=>{assert.equal(method,"GET");return {object:{sha:"b".repeat(40)}};};await assert.rejects(publish(api,opts),/Base moved/);});
test("publisher creates draft PR without force updates",async()=>{const calls:string[]=[];const api:Api=async(method,path,body:any)=>{calls.push(method+" "+path);if(path.startsWith("/git/ref/heads"))return {object:{sha,url:"https://api.github.com/repos/en0ma/demo/git/commits/"+sha}};if(path.startsWith("/pulls?"))return [];if(method==="GET")return {tree:{sha}};if(path==="/pulls"){assert.equal(body.draft,true);return {html_url:"https://github.com/en0ma/demo/pull/1",number:1};}return {sha};};const r=await publish(api,opts);assert.equal(r.number,1);assert.ok(calls.includes("POST /git/refs"));assert.ok(!calls.some(c=>c.startsWith("PATCH")));});
