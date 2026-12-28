export type Entry={state:"pending"}|{state:"created";number:number};
export interface Journal{
 read(key:string):Promise<Entry|undefined>;
 // Must atomically create an absent key; reject if it already exists.
 reserve(key:string):Promise<void>;
 // Must durably replace the pending entry before returning.
 commit(key:string,number:number):Promise<void>;
}
export async function journaledCreate(journal:Journal,key:string,create:()=>Promise<number>,verify:(number:number)=>Promise<void>):Promise<number>{
 const prior=await journal.read(key);
 if(prior?.state==="pending")throw Error("Uncertain issue creation; operator reconciliation required: "+key);
 if(prior?.state==="created"){await verify(prior.number);return prior.number;}
 await journal.reserve(key);
 const number=await create();
 if(!Number.isSafeInteger(number)||number<=0)throw Error("Invalid issue number");
 await verify(number);
 await journal.commit(key,number);
 return number;
}
