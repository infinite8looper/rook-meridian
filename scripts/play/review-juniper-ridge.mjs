// Earned checkpoint files from both routes. Never install on the public site.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,folder]=process.argv.slice(2);
if(!folder||resolve(site)===process.cwd())throw Error('Supply a private build and the Juniper ridge checkpoints.');
const root=await mkdtemp(join(tmpdir(),'rook-ridge-')),starts=[];
try{
 for(const [id,name,title,step,other=false] of [
  ['stores','hull','The requisition',null],['motor','glass','The governor',null,true],
  ['pass','docket','The seal',0],['glider','padWind','A proper knot',0],
  ['tower','alarm','Above the ice',0],['tools','key','One more seat',0],
  ['scramble','launch','Under my wing',0],['flight','flight','Lintel at the ridge',1],
  ['jackal','flight','Jackal at the ridge',1,true],['capital','capital','The cloaked flagship',1],
  ['return','berth','Return to the surface',1],['socket','pad-socket','The service hatch',2],
  ['engine','pad-confirm','Original engine',2],['copy','pad-confirm','Cradle recording',2,true],
  ['register','pad-apronCase','Otto’s register',2],['lighter','lift-start','The last lighter',3],
  ['stern','lift-berth','The two white lamps',3,true],['class','deck-schoolTrace','Mina’s call',4],
  ['bunk','deck-schoolPage','The page in the book',4,true],['phone','deck-schoolDesk','The returned pot',4],
  ['ticket','deck-schoolPocket','The number on the back',4,true],['board','deck-board','Four flights',4],
  ['otto','deck-ask','Otto’s answer',4],['gate','sortie','Alpha lead',5],['echo','sortie','Alpha in the Jackal',5,true]
 ]){
  const checkpoint=(other?'photograph':'remember')+'-'+name;
  const pilot=JSON.parse(await readFile(join(folder,checkpoint+'.json'),'utf8'));
  if(pilot.slot!=='classic'||pilot.chapter!==12||(pilot.mission?.step??null)!==step||
   pilot.lairReading!==(other?'tape':'print')||!pilot.cradleEngine)throw Error('Unexpected checkpoint for '+id);
  const file=join(root,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  starts.push({file,id,title,note:(step>=4?'Night Ferry':'Juniper Beacon')+' · '+title,action:null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
