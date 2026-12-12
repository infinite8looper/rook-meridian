// Print the fitted plates, instruments and individual switch assignments for
// each registered hull. Read-only, using the same fittings as a regular flight.
import {game} from './seed-chapter.mjs';

const {run}=game();
const rows=run(`U.ships.map((h,index)=>{
 p.ship=index;
 const fit=cockpitFit(h),armament=[];
 if(fit.frame==='fighter')for(let n=1;n<=6;n++){
  const key=hardpointKey(n);
  armament.push(key===null?'spare':key.startsWith('t')?'T'+(Number(key.slice(1))+1):'G'+(Number(key)+1));
 }
 const action=deckRoleAction(fit.role);
 return [h.name,fit.frame,fit.role+' / '+action[0],fit.frame==='hauler'?'THR REV BST CUT':fit.frame==='scout'?'Scan / Throttle rotary / Tractor target / Tractor all loot':fit.frame==='courier'?'Shield batteries / Hull nanobots · Go To / Dock / Formation':armament.join(' ')+' · Contact / target fitting dials'];
})`);
console.log('| Ship | Forward and aft plates | Role display / normal action | Painted lower rail |');
console.log('| --- | --- | --- | --- |');
for(const row of rows)console.log('| '+row.join(' | ')+' |');
