import {readdir,lstat,open} from "node:fs/promises";
import {constants} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {validateChanges} from "./policy.ts";
import type {Change} from "./github.ts";
type Entry={hash:string;mode:number;content:Buffer};
export async function snapshot(root:string){
 const entries=new Map<string,Entry>();let total=0,count=0;
 async function walk(dir:string,prefix:string){
 for(const name of await readdir(dir)){
 const path=prefix+name,full=join(dir,name);
 if(++count>10000)throw Error("Workspace entry limit");
 const stat=await lstat(full);
 if(stat.isDirectory()){await walk(full,path+"/");continue;}
 if(!stat.isFile()||stat.nlink!==1)throw Error("Unsupported file type: "+path);
 if(stat.size>2000000||total+stat.size>30000000)throw Error("Workspace size limit");
 const handle=await open(full,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const actual=await handle.stat();if(!actual.isFile()||actual.size!==stat.size||actual.ino!==stat.ino||actual.dev!==stat.dev)throw Error("Workspace changed during snapshot");
 const content=await handle.readFile();total+=content.length;
 entries.set(path,{hash:createHash("sha256").update(content).digest("hex"),mode:stat.mode&0o111,content});
 }finally{await handle.close();}
 }
 }
 await walk(root,"");return entries;
}
export function changes(before:Map<string,Entry>,after:Map<string,Entry>):Change[]{
 const result:Change[]=[];
 for(const path of new Set([...before.keys(),...after.keys()])){
 const a=before.get(path),b=after.get(path);
 if(a?.hash===b?.hash&&a?.mode===b?.mode)continue;
 if(a?.mode||b?.mode)throw Error("Executable change unsupported");
 if(!b){result.push({path,content:null});continue;}
 const content=new TextDecoder("utf-8",{fatal:true}).decode(b.content);
 if(content.includes("\0")||/-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}/.test(content))throw Error("Potential secret or binary content: "+path);
 result.push({path,content});
 }
 validateChanges(result.map(c=>c.path));return result;
}
