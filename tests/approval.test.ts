import {test} from "node:test";
import assert from "node:assert/strict";
import {approved,approvalFingerprint} from "../src/github/approval.ts";
const issue={number:1,title:"Task",body:"Implement feature",user:{login:"en0ma"}};
const label="swarm:approved:"+approvalFingerprint(issue).slice(0,24);
test("approval binds exact task content and identity",()=>{
 assert.equal(approved(issue,[label]),true);
 for(const changed of [{...issue,title:"Changed"},{...issue,body:"Changed"},{...issue,number:2},{...issue,user:{login:"other"}}])assert.equal(approved(changed,[label]),false);
});
test("missing or ambiguous approval fails closed",()=>{
 assert.equal(approved(issue,[]),false);
 assert.equal(approved(issue,[label,"swarm:approved:invalid"]),false);
});
