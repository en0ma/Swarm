import {test} from "node:test";
import assert from "node:assert/strict";
import {withInstallationToken} from "../src/github/app.ts";
const opts={appId:"1",privateKey:"unused",installationId:2,repositoryId:3};
test("scoped token is revoked after successful work",async()=>{
 const events:string[]=[];
 const result=await withInstallationToken(opts,async token=>{assert.equal(token,"temporary");events.push("work");return 42;},{issue:async o=>{assert.equal(o.repositoryId,3);events.push("issue");return {token:"temporary",expires_at:"later"};},revoke:async t=>{assert.equal(t,"temporary");events.push("revoke");}});
 assert.equal(result,42);assert.deepEqual(events,["issue","work","revoke"]);
});
test("failed work still revokes token",async()=>{
 let revoked=false;
 await assert.rejects(withInstallationToken(opts,async()=>{throw Error("worker failed");},{issue:async()=>({token:"temporary",expires_at:"later"}),revoke:async()=>{revoked=true;}}),/worker failed/);
 assert.ok(revoked);
});
test("revocation failure is surfaced",async()=>{
 await assert.rejects(withInstallationToken(opts,async()=>42,{issue:async()=>({token:"temporary",expires_at:"later"}),revoke:async()=>{throw Error("revocation uncertain");}}),/revocation uncertain/);
});
