// Local-only earned pilots. Never ship review-starts.html with Pages.
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,lounge,heat,deck,direct,copy,win,close]=process.argv.slice(2);
if(!close||resolve(site)===process.cwd())throw Error('Supply the private build, Wager lounge, second heat, landing, both rescue directories and two winning runs.');
const temp=await mkdtemp(join(tmpdir(),'rook-flight-line-')),starts=[];
try{
 for(const [id,title,description,folder,save] of [
  ['announce','The Wager','Hollis agrees to race. Look through the near ring.',lounge,'lounge-announce'],
  ['turn','Another attempt','Watch the return to the grid. Enter returns control early.',heat,'turn'],
  ['rematch','Heat two','Follow the gold fighter as the camera arcs back to the starting grid.',heat,'rematch'],
  ['finish','The flag','Watch Hollis concede and the flight return to Rook.',win,'payout'],
  ['close','A close finish','Watch for the second racer under the timing lights.',close,'payout'],
  ['plans','Five on the register','Check the landing crew’s plans before the ship leaves.',deck,'deck-copies'],
  ['bunk','The night watch','Wake up beside the hangar and hear what Ward remembers.',direct,'final-brief-bunk'],
  ['proof','Two halves','Look for the loop below the signature. Continue to hear Orrel’s orders.',direct,'final-brief-proof'],
  ['terms','A difficult order','Listen to Kade’s promise, then learn who sent the ticket.',direct,'final-brief-terms'],
  ['sail','The other bay','Say goodbye to Hasumi before he catches his ship.',copy,'brief-sail'],
  ['offer','Ward’s flight suit','Review stores before you accept the rescue.',direct,'final-brief-offer'],
  ['lead','The flight line','Hear Rook’s answer and launch with Ward and Kade.',direct,'final-brief-lead']
 ]){
  const pilot=JSON.parse(await readFile(join(folder,save+'.json'),'utf8')),m=pilot.mission;
  const ok=folder===lounge?pilot.chapter===5&&m?.wagerLine===9:
   folder===heat?pilot.chapter===5&&m?.wagerRace?.phase===(id==='turn'?'retry':'countdown'):
   folder===win||folder===close?pilot.chapter===5&&m?.wagerRace?.phase==='won'&&m.wagerRace.payout:
   folder===deck?pilot.chapter===9&&m?.kesselLine==='copies':
   pilot.chapter===10&&pilot.port==='Battleship Night Ferry'&&(m?.rescueLine||pilot.rescueBookmark||'bunk')===id;
  if(!ok||pilot.slot!=='classic')throw Error('Unexpected pilot for '+id);
  const file=join(temp,id+'.json');
  await writeFile(file,JSON.stringify({pilot}));
  // The phone pilot pressed Return to flight. Replay the actual saved
  // crossing with the same flight recorder action offered after a loss.
  const replay=id==='close'&&m.wagerRace.payout.manualCamera;
  if(replay&&!m.wagerRace.payout.checkpoint)throw Error('Missing finish checkpoint');
  starts.push({file,id,title,note:description,action:replay?'respawn':null});
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(temp,{recursive:true,force:true});
}
