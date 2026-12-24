import {test} from "node:test";
import assert from "node:assert/strict";
import {leaseMetadata,nextLease} from "../src/github/lease.ts";
test("lease increments persisted attempts and sets expiry",()=>{
 const now=1000000;
 assert.deepEqual(leaseMetadata(nextLease(["swarm:attempt:1"],now)),{attempts:2,leaseUntil:now+1200000});
});
test("active leases and exhausted attempts reject admission",()=>{
 assert.throws(()=>nextLease(["swarm:lease:1001"],1000));
 assert.throws(()=>nextLease(["swarm:attempt:3"],1000));
});
test("ambiguous or malformed lease metadata fails closed",()=>{
 assert.throws(()=>leaseMetadata(["swarm:attempt:1","swarm:attempt:2"]));
 assert.throws(()=>leaseMetadata(["swarm:lease:NaN"]));
});
