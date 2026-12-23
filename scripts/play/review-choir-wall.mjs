// Earned wall crossings only. This menu is for local review, outside the Pages build.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,desk,launch,wall]=process.argv.slice(2);
if(!wall||resolve(site)===process.cwd())throw Error('Supply the private site, dealer pilots, arrival pilots and wall checkpoints.');
const scratch=await mkdtemp(join(tmpdir(),'rook-wall-')),starts=[];
try{
 for(const [id,title,source,checkpoint,step] of [
  ['exchange','Exchange for the Jackal',desk,'photograph-hull',null],
  ['locker','Rearm from the locker',desk,'photograph-deck-ready',4],
  ['rim','First sight of the wall',launch,'remember-arrival',6],
  ['jackal','The unmodified reactor',launch,'locker-arrival',6],
  ['core','The first generator',wall,'locker-wall-fight0',6],
  ['second','Across the trench',wall,'photograph-wall-fight1',6],
  ['third','Two wells dark',wall,'remember-wall-fight2',6],
  ['last','The last circuit',wall,'locker-wall-fight3',6],
  ['field','The shield drains',wall,'photograph-wall-approach',6],
  ['lock','Through the petals',wall,'remember-wall-door',6],
  ['city','The other side',wall,'remember-wall-city',7]
 ]){
  const pilot=JSON.parse(await readFile(join(source,checkpoint+'.json'),'utf8'));
  if(pilot.slot!=='classic'||pilot.chapter!==12||(pilot.mission?.step??null)!==step||
    step===6&&!pilot.mission?.expeditionState?.outerFlight||step===7&&!pilot.mission?.expeditionState?.innerFlight)
   throw Error('Unexpected checkpoint for '+id);
  const file=join(scratch,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  starts.push({file,id,title,note:'Choir Heart · '+title,action:null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(scratch,{recursive:true,force:true});
}
