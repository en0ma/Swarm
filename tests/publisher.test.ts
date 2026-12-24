import {test} from "node:test";
import assert from "node:assert/strict";
import {validateChanges,taskBranch} from "../src/publisher/policy.ts";
test("ordinary paths accepted",()=>assert.doesNotThrow(()=>validateChanges(["src/main.ts","tests/main.test.ts"])));
test("protected and traversal paths rejected",()=>{for(const p of [".github/workflows/a.yml","../a","/etc/passwd",".git/config","src/.env","a\\b","a\nfile"])assert.throws(()=>validateChanges([p]));});
test("stable branch",()=>{assert.equal(taskBranch(12),"swarm/task-12");assert.throws(()=>taskBranch(-1));});
