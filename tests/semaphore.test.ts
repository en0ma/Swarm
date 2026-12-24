import {test} from "node:test";
import assert from "node:assert/strict";
import {semaphore} from "../src/runtime/semaphore.ts";
test("verification is FIFO and never overlaps",async()=>{
 const s=semaphore(1),order:number[]=[];let peak=0;
 await Promise.all([1,2,3].map(i=>s.run(async()=>{order.push(i);peak=Math.max(peak,s.usage().active);await new Promise(r=>setTimeout(r,5));})));
 assert.deepEqual(order,[1,2,3]);assert.equal(peak,1);assert.deepEqual(s.usage(),{active:0,waiting:0});
});
test("failure releases slot",async()=>{
 const s=semaphore(1);const a=s.run(async()=>{throw Error("failed");});const b=s.run(async()=>42);
 await assert.rejects(a,/failed/);assert.equal(await b,42);
});
test("aborted waiter never runs",async()=>{
 const s=semaphore(1),c=new AbortController();let release!:()=>void;
 const a=s.run(()=>new Promise<void>(r=>{release=r;}));
 const b=s.run(async()=>{assert.fail("aborted waiter ran");},c.signal);
 const d=s.run(async()=>42);c.abort();await assert.rejects(b);release();await a;assert.equal(await d,42);assert.deepEqual(s.usage(),{active:0,waiting:0});
});
