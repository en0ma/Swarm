import {test} from "node:test";
import assert from "node:assert/strict";
import {assertPaidProviderReady} from "../src/inference/release-gate.ts";
test("all unverified providers fail closed",()=>{
 for(const provider of ["beam","runpod","runpod-serverless","unknown"])assert.throws(()=>assertPaidProviderReady(provider),/Paid inference disabled/);
});
