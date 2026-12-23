// Earn these saves at Night Ferry. Build a private, in-memory review menu only.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,folder]=process.argv.slice(2);
if(!folder||resolve(site)===process.cwd())throw Error('Supply a private build and the earned Night Ferry saves.');
const root=await mkdtemp(join(tmpdir(),'rook-ferry-')),starts=[];
try{
 for(const [id,name,title,key] of [
  ['dispatch','remember-mess-seal','The signals office','seal'],
  ['debt','remember-mess-messSignature','Ward’s signature','messSignature'],
  ['offer','remember-mess-offer','Preflight with Kade','offer'],
  ['signed','photograph-mess-signed','The order is signed','signed'],
  ['cradle','remember-mess-messCradle','Rigging the cradle','messCradle'],
  ['carrier','remember-carrier','On the flight line',1],
  ['launch','remember-star-before-launch','Launch into the cloud',1],
  ['home','qc258-photograph-result','Crossing home',2]
 ]){
  const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
  const stage=typeof key==='number'?pilot.mission?.step:pilot.mission?.lairLine||pilot.lairBookmark||'seal';
  const placed=id==='home'?pilot.system==='Omicron Minor'&&!pilot.port:pilot.port==='Battleship Night Ferry';
  if(pilot.slot!=='classic'||pilot.chapter!==11||stage!==key||!placed)throw Error('Unexpected pilot for '+id);
  const file=join(root,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  starts.push({id,file,title,note:'Night Ferry · '+title,action:null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
