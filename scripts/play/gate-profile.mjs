// node scripts/play/gate-profile.mjs <gate-wing output directory> [threshold in ms]
// Capture with ROOK_CPU_PROFILE=1. The compositor timestamp and the actual
// callback can be a frame apart. Show both intervals and count samples between
// callbacks only. Counts are samples, not milliseconds of exclusive CPU time.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const [directory,limit='80']=process.argv.slice(2);
if(!directory||!(Number(limit)>0))throw Error('Supply a gate-wing directory and a positive threshold in ms');
const read=name=>JSON.parse(readFileSync(join(directory,name),'utf8'));
const {navigationStart,gateTimeline:frames}=read('log.json');
if(!Number.isFinite(navigationStart)||!frames?.length)throw Error('Record gate-wing with ROOK_CPU_PROFILE=1');
const {timeDeltas,startTime,nodes,samples}=read('browser.cpuprofile');
const names=new Map(),parents=new Map();
for(const {id,callFrame,children=[]} of nodes){
 names.set(id,callFrame.functionName||'line '+(callFrame.lineNumber+1));
 for(const child of children)parents.set(child,id);
}
let time=startTime-navigationStart*1e6;
const ticks=timeDeltas.map((delta,i)=>({ms:(time+=delta)/1000,id:samples[i]}));
// Chrome occasionally reports samples slightly out of timestamp order.
ticks.sort((a,b)=>a.ms-b.ms);
if(ticks[0]?.ms>frames.at(-1)[1]||ticks.at(-1)?.ms<frames[0][1])throw Error('CPU and frame clocks do not overlap');
let cursor=0;
const counts={};
for(let i=1;i<frames.length;i++){
 const [raf,start,leg]=frames[i-1], [next,end]=frames[i];
 const index=counts[leg]=(counts[leg]||0)+1;
 if(Math.max(next-raf,end-start)<Number(limit))continue;
 while(cursor<ticks.length&&ticks[cursor].ms<start)cursor++;
 const calls=new Map();
 while(cursor<ticks.length&&ticks[cursor].ms<end){
  const id=ticks[cursor++].id,parent=names.get(parents.get(id));
  const key=names.get(id)+(parent?' in '+parent:'');
  calls.set(key,(calls.get(key)||0)+1);
 }
 const top=[...calls].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name,n])=>n+' × '+name);
 console.log(leg,index,'rAF',Math.round(next-raf),'ms, callback',Math.round(end-start),'ms',top.join(', '));
}
