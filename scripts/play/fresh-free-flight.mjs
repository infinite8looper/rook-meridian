/* A fresh Free Flight pilot who touches nothing: who opens fire, when, from where, and can
   the pilot see it? No input at all is sent after the Free flight click. The page is only read.
     node scripts/play-driver.mjs --scenario scripts/play/fresh-free-flight.mjs --output <dir> [--canvas] */
export const name='fresh-free-flight';
const READ=`(()=>{const f=flight,ships=world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&!e.dead&&!e.docked);
 const row=e=>({id:e.id,kind:e.kind,name:e.name,faction:e.faction||null,standing:e.faction?factionStanding(e.faction):null,hostile:isHostile(e),d:Math.round(dist(e.pos,f.pos)),
  aggressed:!!e.aggressed,retaliating:!!e.retaliating,foe:e.foe??e.targetId??null});
 const shots=bolts.filter(b=>b.who!=='player');const owners={};for(const b of shots){const k=String(b.who??b.owner??'?');owners[k]=(owners[k]||0)+1}
 return {mode,simTime,system:p.system,port:p.port,pos:f.pos.map(Math.round),hull:p.hull,shield:p.shield,maxShield:maxShield(),
  hostiles:ships.filter(isHostile).map(row).sort((a,b)=>a.d-b.d).slice(0,6),nearest:ships.map(row).sort((a,b)=>a.d-b.d).slice(0,6),shots:shots.length,owners,
  nearestShot:shots.length?Math.round(Math.min(...shots.map(b=>dist(b.pos,f.pos)))):null,target:target()?.name||null,
  toast:(document.querySelector('#toast')||{}).textContent||'',base:world[0]?{name:world[0].name,d:Math.round(dist(world[0].pos,f.pos))}:null}})()`;
export default async function fresh(play){
 await play.waitFor(`mode==='home'&&!!ui.querySelector('[data-action="slot:free"]')`);
 await play.clickSelector('[data-action="slot:free"]');
 await play.waitFor("mode==='flight'&&!!flight&&!!p");
 const began=Date.now(),rows=[],frames=[];let previous=null,firstShots=null,firstHit=null,lastFrame=-1e9;
 const seconds=+(process.env.FRESH_SECONDS||75);
 while(Date.now()-began<seconds*1000){
  const s=await play.evaluate(READ),t=+((Date.now()-began)/1000).toFixed(1);rows.push({t,...s});
  if(s.mode!=='flight'){play.note('left flight at '+t+' s: '+s.mode);break}
  if(firstShots==null&&s.shots){firstShots=t;play.note('first hostile shots in the air at '+t+' s: '+JSON.stringify({owners:s.owners,nearestShot:s.nearestShot,hostiles:s.hostiles,nearest:s.nearest}))}
  const total=s.hull+s.shield;
  if(previous!=null&&total<previous-.01&&firstHit==null){firstHit=t;play.note('first damage at '+t+' s: shield '+s.shield.toFixed(1)+'/'+s.maxShield+' hull '+s.hull.toFixed(1)+' '+JSON.stringify({hostiles:s.hostiles,owners:s.owners,toast:s.toast}))}
  previous=total;
  if(Date.now()-lastFrame>4000&&frames.length<16){lastFrame=Date.now();const got=await play.sequence('idle-'+String(frames.length).padStart(2,'0'),1,0);
   frames.push({...got[0],label:'t+'+Math.round(t)+'s shield '+Math.round(100*s.shield/s.maxShield)+'% hull '+Math.round(s.hull)+' shots '+s.shots+' hostiles '+s.hostiles.length})}
  await play.wait(200);
 }
 const last=rows.at(-1);
 play.note('start '+JSON.stringify(rows[0]));
 play.note('summary '+JSON.stringify({firstShots,firstHit,endMode:last.mode,endT:last.t,shield:last.shield,hull:last.hull,minShield:Math.min(...rows.map(r=>r.shield)),hostilesAtEnd:last.hostiles,
  timeline:rows.filter((r,i)=>i%25===0).map(r=>({t:r.t,shield:Math.round(r.shield),hull:Math.round(r.hull),shots:r.shots,h:r.hostiles.map(h=>h.name+'@'+h.d).join(';')}))}));
 await play.shot('02-end');
 if(frames.length)await play.sheet('01-idle-sheet',frames,{cols:4});
 play.assertNoErrors();
}
