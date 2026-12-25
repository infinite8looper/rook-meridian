// Fly a taken posting by doing only what the order plate says.
const LOOK=`(()=>{const t=e=>e?e.textContent.trim().replace(/\\s+/g,' '):'';const pl=ui.orderPlate;const shown=pl&&!pl.hidden&&getComputedStyle(pl).display!=='none';
 const h=mode==='flight'?world.filter(e=>e.kind==='enemy'&&!e.dead&&isHostile(e)&&dist(e.pos,flight.pos)<2500).length:0;
 return {mode,plate:shown?(q=>[t(q.cap),t(q.verb),t(q.object),'|',t(q.goal),t(q.progress)].join(' ').trim())(pl.parts):'',toast:t(document.querySelector('#toast')),cap:typeof radio!=='undefined'&&radio&&radio.time>0?radio.speaker+': '+radio.line:'',phase:p.mission?.warrant?.phase,step:p.mission?.step,cr:p.credits,h,hull:Math.round(p.hull),near:!!(cruiseOn=()=>flight.cruise)(),tgt:target()?.name,d:target()?Math.round(dist(target().pos,flight.pos)):null,job:!!p.mission,ch:p.chapter}})()`;
export default async function r(play){
 const fs=await import('node:fs'),{fly}=await import(process.cwd()+'/scripts/play/pilot.mjs');
 await play.loadSave(JSON.parse(fs.readFileSync(process.env.SAVE)).pilot);await play.wait(2500);
 if((await play.evaluate(LOOK)).mode==='station'){await play.clickSelector('[data-action="launch"]');await play.wait(1500)}
 let kept=false,firing=false,was='',wasT='',hpAt=0,said='',shots=0,lastKey='',lastAt=0;const T0=Date.now(),limit=+(process.env.LIMIT||480)*1000;
 while(Date.now()-T0<limit){
  const s=await play.evaluate(LOOK),line=[s.plate,s.cap,s.toast].join(' || ').replace(/[\d.,]+/g,'#');
  if(line!==said){said=line;play.note(Math.round((Date.now()-T0)/1000)+'s '+[s.mode,s.phase,s.cr,s.hull,s.h,s.tgt,s.d].join(' ')+' :: '+[s.plate,s.cap,s.toast].join(' || '));}
  if((process.env.FREE?s.mode==='station'||s.job:!s.job)||s.mode==='dead')break;
  if(/HOLD J/.test(s.plate)){if(!firing){firing=true;await play.keyDown('KeyJ')}}else if(firing){firing=false;await play.keyUp('KeyJ')}
  if(s.phase==='inspect'&&!kept){kept=true;await play.evaluate('save()');fs.writeFileSync(process.env.OUT+'.inspect',JSON.stringify({format:JSON.parse(fs.readFileSync(process.env.SAVE)).format,pilot:JSON.parse(await play.evaluate('JSON.stringify(p)'))}))}
  if(s.phase!==was||s.tgt!==wasT||Date.now()-hpAt>15000){was=s.phase;wasT=s.tgt;hpAt=Date.now();play.note('   ship '+JSON.stringify(await play.evaluate("[Math.round(p.hull),Math.round(p.shield),Math.round(flight.energy),target()&&Math.round(target().health),target()&&Math.round(target().maxHealth),p.kills,p.bots,p.bats,p.missiles,p.gun]")))}
  if(/HOLD J/.test(s.plate)){await play.wait(250);continue}
  const k=/^(Enter|Tab|Space|F\d+|[A-Z])\b/.exec(s.plate)?.[1];
  if(k&&(k!==lastKey||Date.now()-lastAt>(k==='J'?0:s.h?1500:6000))){lastKey=k;lastAt=Date.now();await play.tap(/^[A-Z]$/.test(k)?'Key'+k:k,90);if(shots<14)await play.shot('j'+String(++shots).padStart(2,'0')+'-'+k)}
  await play.wait(s.h?300:1200);
 }
 await play.wait(4000);await play.shot('end');play.note(JSON.stringify(await play.evaluate(LOOK)));
 await play.evaluate('save()');fs.writeFileSync(process.env.OUT,JSON.stringify({format:JSON.parse(fs.readFileSync(process.env.SAVE)).format,pilot:JSON.parse(await play.evaluate('JSON.stringify(p)'))}));
 play.assertNoErrors();
}
