import {test} from "node:test";
import assert from "node:assert/strict";
import {propose} from "../src/planner/model.ts";
test("model planning validates scope and JSON",async()=>{const p={project:"demo",goal:"app",tasks:[{key:"a",title:"A",prompt:"Build A",dependsOn:[],priority:50}]};const registered=new Set(["demo","other"]);assert.deepEqual(await propose("app","demo",registered,async()=>JSON.stringify(p)),p);await assert.rejects(propose("app","demo",registered,async()=>JSON.stringify({...p,project:"other"})));await assert.rejects(propose("app","demo",registered,async()=>"not JSON"));});
