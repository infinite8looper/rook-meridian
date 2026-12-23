// Earned saves from the two landings. Never write the pilot menu into the public site.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,folder]=process.argv.slice(2);
if(!folder||resolve(site)===process.cwd())throw Error('Supply the private build and both sets of Juniper pilots.');
const root=await mkdtemp(join(tmpdir(),'rook-lab-')),starts=[];
try{
 for(const [id,name,title,key=id] of [
  ['arrivals','remember-place','Under the runway','place'],['leaf','photograph-leaf','The first page'],
  ['unload','remember-unload','The cradle'],['desk','remember-cupDesk','Coffee for the night desk','cupDesk'],
  ['ticket','photograph-cupPocket','The last ticket','cupPocket'],['hand','photograph-hand','The sling'],
  ['record','remember-record','The three readings'],['choose','photograph-choose','Ask Senet'],
  ['negative','remember-negative','The return mark'],['recorder','photograph-recorder','The ward recorder'],
  ['answer','photograph-answer','The duty book'],['sound','remember-sound','Sound the glyphs'],
  ['lit','photograph-lit','Beside her sleeve'],['there','remember-there','Beyond the far gate'],
  ['map','remember-next','Quill’s map',null],['echo','photograph-next','Quill’s second note',null]
 ]){
  const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
  const mission=pilot.mission;
  if(pilot.slot!=='classic'||pilot.port!=='Toledo'||pilot.system!=='Omicron Minor'||
     (key?pilot.chapter!==11||mission?.index!==11||(mission.lairLine||(mission.step===3?'place':'record'))!==key:
          pilot.chapter!==12||mission||!pilot.folioAwake))throw Error('Unexpected checkpoint for '+id);
  const file=join(root,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  starts.push({file,id,title,note:'Juniper Beacon · '+title,action:null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
