import {promises as fs} from 'node:fs';
import path from 'node:path';
export interface Trace {id:string;at:string;sessionId:string;model:string;provider:string;mode:string;costUsd:number;estimatedCostUsd:number;latencyMs:number;cacheHit:boolean;piiDetected:boolean;escalated:boolean;simulation:boolean;success:boolean;detail?:string;}
const file=path.join(process.cwd(),process.env.TELEMETRY_FILE||'.data/telemetry.jsonl');
export interface TraceRepository {append(trace:Trace):Promise<void>;list(limit?:number):Promise<Trace[]>;clear():Promise<void>;}
class FileTraceRepository implements TraceRepository {private writeQueue=Promise.resolve();async append(trace:Trace){this.writeQueue=this.writeQueue.then(async()=>{await fs.mkdir(path.dirname(file),{recursive:true});await fs.appendFile(file,JSON.stringify(trace)+'\n',{encoding:'utf8',mode:0o600});});await this.writeQueue;}async list(limit=200){try{await this.writeQueue;const content=await fs.readFile(file,'utf8');return content.trim().split('\n').filter(Boolean).slice(-Math.min(1000,limit)).reverse().map(line=>JSON.parse(line) as Trace);}catch(err){if((err as NodeJS.ErrnoException).code==='ENOENT')return [];throw err;}}async clear(){await this.writeQueue;await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,'',{mode:0o600});}}
export const traceStore:TraceRepository=new FileTraceRepository();
export function newTrace(sessionId:string,partial:Omit<Trace,'id'|'at'|'sessionId'>):Trace{return {id:crypto.randomUUID(),at:new Date().toISOString(),sessionId,...partial};}
