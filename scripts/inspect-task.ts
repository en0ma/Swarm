import {approvalFingerprint} from "../src/github/approval.ts";
const repo=process.env.GITHUB_REPOSITORY,token=process.env.GITHUB_TOKEN,id=Number(process.argv[2]);
if(!repo||!token||!Number.isSafeInteger(id)||id<1)throw Error("Usage: node scripts/inspect-task.ts ISSUE");
const r=await fetch("https://api.github.com/repos/"+repo+"/issues/"+id,{redirect:"error",headers:{authorization:"Bearer "+token,accept:"application/vnd.github+json"},signal:AbortSignal.timeout(30000)});
if(!r.ok)throw Error("Issue API "+r.status);
const row=await r.json();
if(row.pull_request)throw Error("Not an issue");
console.log(JSON.stringify({number:row.number,author:row.user?.login,title:row.title,body:row.body,state:row.state,fingerprint:approvalFingerprint(row)},null,2).replace(/::/g,"\\u003a\\u003a"));
