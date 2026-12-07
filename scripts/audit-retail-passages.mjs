// Compare all ordinary free-flight passages against a decoded retail DATA tree.
// Usage: node scripts/audit-retail-passages.mjs /path/to/fl_release/DATA
import fs from 'node:fs';
import path from 'node:path';
import {game} from './play/seed-chapter.mjs';

const names={};
for(const [prefix,list] of Object.entries({
 LI:'New York|California|Colorado|Texas|Alaska',BR:'New London|Manchester|Cambridge|Leeds|Dublin|Edinburgh',
 KU:'New Tokyo|Shikoku|Kyushu|Honshu|Hokkaido|Chugoku|Tohoku',RH:'New Berlin|Hamburg|Stuttgart|Frankfurt|Dresden',
 IW:'Bering|Hudson|Magellan|Cortez|Kepler|Galileo',BW:'Omega-3|Omega-5|Omega-7|Omega-11|Sigma-13|Sigma-17|Sigma-19|Tau-23|Tau-29|Tau-31',
 EW:'Tau-37|Omicron Beta|Omega-41|Omicron Theta|Unknown Alpha|Unknown Gamma',HI:'Omicron Alpha|Omicron Gamma'
})){
 list.split('|').forEach((name,i)=>{names[prefix+String(i+1).padStart(2,'0')]=name});
}
const data=process.argv[2];
if(!data)throw Error('Supply the decoded original fl_release/DATA directory.');
function child(dir,name){
 const entry=fs.readdirSync(dir).find(f=>f.toLowerCase()===name.toLowerCase());
 if(!entry)throw Error('Missing '+path.join(dir,name));
 return path.join(dir,entry);
}
const charts=child(child(data,'universe'),'systems');
const {run}=game();run("p.slot='classic';p.chapter=13");
const mismatches=[],geometryMismatches=[],counts={gate:0,standard:0,light:0,orange:0,red:0,green:0};
for(const [code,name] of Object.entries(names)){
 const ini=fs.readFileSync(child(child(charts,code),code+'.ini'),'latin1');
 const expected=[],mouths=new Map();
 for(const block of ini.split(/^\s*\[/m)){
  if(!/^object\]/i.test(block))continue;
  const field=key=>block.match(new RegExp('^\\s*'+key+'\\s*=\\s*([^;\\r\\n]+)','im'))?.[1].trim();
  const dest=field('goto')?.split(',')[0].trim().toUpperCase();
  if(!names[dest]||dest===code)continue;
  const archetype=field('archetype').toLowerCase();
  const kind=archetype==='jumpgate'?'gate':archetype==='jumphole'?'standard':archetype.replace(/^jumphole_/,'');
  if(!Object.hasOwn(counts,kind))throw Error('Unrecognized '+archetype+' in '+code);
  counts[kind]++;
  if(kind!=='gate'){
   const vector=value=>value.split(',').map(Number);
   const rotation=vector(field('rotate')||'0,0,0');
   if(rotation[0]||rotation[2])throw Error('Pitch or roll in '+field('nickname'));
   mouths.set(field('nickname'),{destination:names[dest],pos:vector(field('pos')),yawDegrees:rotation[1]});
  }
  expected.push(names[dest]+' · '+kind);
 }
 const actual=JSON.parse(run(`arrive(${JSON.stringify(name)});JSON.stringify(world.filter(e=>e.destination).map(e=>[
  e.destination,e.kind==='hole'?gateFieldState(e,worldClock).holeVariant:e.kind]))`))
  .filter(([dest])=>Object.values(names).includes(dest)&&dest!==name).map(([dest,kind])=>dest+' · '+kind);
 const charted=JSON.parse(run("JSON.stringify(world.filter(e=>e.kind==='hole'&&e.holeChart).map(e=>e.holeChart))"));
 for(const {nickname,destination,pos,yawDegrees} of charted){
  const match=mouths.get(nickname);
  if(!match||match.destination!==destination||match.yawDegrees!==yawDegrees||match.pos.some((v,i)=>v!==pos[i])){
   geometryMismatches.push({system:name,nickname,expected:match,actual:{destination,pos,yawDegrees}});
  }
  mouths.delete(nickname);
 }
 for(const nickname of mouths.keys())geometryMismatches.push({system:name,missing:nickname});
 if(expected.sort().join('\n')!==actual.sort().join('\n'))mismatches.push({code,name,expected,actual});
}
console.log(JSON.stringify({charts:Object.keys(names).length,counts,mismatches,geometryMismatches},null,2));
if(mismatches.length||geometryMismatches.length)process.exitCode=1;
