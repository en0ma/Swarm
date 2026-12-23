import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm,symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {snapshot,changes} from "../src/publisher/snapshot.ts";
test("snapshot extracts text changes and rejects symlinks",async()=>{const dir=await mkdtemp(join(tmpdir(),"swarm-test-"));try{await writeFile(join(dir,"a.txt"),"old");const before=await snapshot(dir);await writeFile(join(dir,"a.txt"),"new");assert.deepEqual(changes(before,await snapshot(dir)),[{path:"a.txt",content:"new"}]);await symlink("/etc/passwd",join(dir,"link"));await assert.rejects(snapshot(dir),/Unsupported/);}finally{await rm(dir,{recursive:true,force:true});}});
