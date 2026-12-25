// Fire every gun class from every mount of every ship a pilot can fly, over
// the whole firing arc, through the live update and trigger code.
// Record the bearings that fired at another commit, for the test to compare:
// node scripts/play/player-gun-arcs.mjs <checkout> > tests/player-gun-arcs.json
import {pathToFileURL} from 'node:url';

export function gunArcs({run}){
 run(`globalThis.arcProbe=(()=>{
  // The full sphere for turrets. Fixed guns bear 60 degrees off the bow, so
  // theirs is a denser cone with a margin outside that.
  const rays=(n,span)=>Array.from({length:n},(_,i)=>{const z=1-(i+.5)/n*span,r=Math.sqrt(1-z*z),t=i*2.399963229728653;return [r*Math.cos(t),r*Math.sin(t),z]});
  const sphere=rays(160,2),cone=rays(96,.6);
  const kind=g=>g.splitBeam?'split':g.registry==='Justice Mk I'?'writ':'plain';
  const guns=turret=>{const seen=new Map();U.guns.forEach((g,i)=>{
   const key=[g.tier,!!g.beam,kind(g)].join('/');if(!!g.turret===turret&&!seen.has(key))seen.set(key,i);
  });return [...seen.values()]};
  function volley(index,gun,turret,range,step){
   p.ship=index;const s=ship(),count=turret?s.turrets||0:s.mounts,bank=Array(count).fill(gun),keep=aimAt;
   p.mounts=turret?[]:bank;p.turretMounts=turret?bank:[];p.gun=turret?0:gun;flight.view=turret?'turret':'chase';
   const fired=Array.from({length:count},()=>''),rays=turret?sphere:cone;let worst=0,at=null,shots=0;
   try{for(let i=0;i<rays.length;i+=step){
    Object.assign(flight,{pos:[0,0,0],direction:V.basis(.3,.2,.6),energy:1e9,mountAim:{},mountShots:{},mountFired:{},gunTimers:[],cruise:0,charge:0});
    world=[];focusId=null;bolts=[];beamShots=[];simTime+=10;
    const hit=V.mul(worldWeaponAxis(rays[i],flight.direction),range);aimAt=()=>({hit,x:.5,y:.5,assist:false});
    for(let k=0;k<4;k++)updatePlayerEquipment(10);
    firePrimary();
    const paths=[...beamShots.map(b=>[b.from,V.unit(V.sub(b.to,b.from))]),...bolts.map(b=>[b.pos,V.unit(b.vel)])];
    let next=0;
    for(let m=0;m<count;m++){
     const shot=flight.mountFired[turret?'t'+m:m]!=null;fired[m]+=shot?1:0;if(!shot)continue;
     const [from,line]=paths[next++],to=V.sub(hit,from),miss=V.len(V.sub(to,V.mul(line,V.dot(to,line))));shots++;
     if(!(V.dot(to,line)>0)||miss>worst){worst=V.dot(to,line)>0?miss:Infinity;at=[m,i]}
    }
    if(next!==paths.length)throw Error('A mount fired without a path');
   }}finally{aimAt=keep}
   return {fired,worst,at,shots};
  }
  return {guns,volley,kind};
 })()`);
 const ships=JSON.parse(run('JSON.stringify(U.ships.map(s=>s.name))'));
 return {ships,fire(index){
  return JSON.parse(run(`(()=>{const out=[],h=U.ships[${index}];
   for(const turret of [false,true]){if(turret&&!h.turrets)continue;const seen=new Set();
    for(const gun of arcProbe.guns(turret)){const g=U.guns[gun];if(g.tier>h.weaponClass)continue;
     // The mount depends on the build, not the tier. Sweep each build finely
     // at close and long range and spot check the remaining tiers.
     const kind=arcProbe.kind(g),fine=!seen.has(kind);seen.add(kind);
     for(const range of fine?[60,1000]:[300])
      out.push({id:[turret?'turret':'fixed',kind,g.tier,g.beam?'beam':'bolt',range].join(' '),gun:g.name,step:fine?1:9,...arcProbe.volley(${index},gun,turret,range,fine?1:9)});
    }}
   return JSON.stringify(out)})()`));
 }};
}
// The first ray of the forward cone more than 57 degrees off the bow.
export const coneEdge=Math.ceil((1-Math.cos(57*Math.PI/180))/.6*96-.5);
// Bearings are packed four to a hexadecimal digit, one string per mount.
export const pack=bits=>bits.replace(/.{1,4}/g,part=>parseInt(part.padEnd(4,'0'),2).toString(16));

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const root=process.argv[2];if(!root)throw Error('Name the checkout to record');
 const {game}=await import(pathToFileURL(root+'/scripts/play/seed-chapter.mjs').href),arcs=gunArcs(game()),out={};
 for(const [i,name] of arcs.ships.entries())out[name]=Object.fromEntries(arcs.fire(i).map(v=>[v.id,v.fired.map(pack).join(' ')]));
 console.log('{\n'+Object.entries(out).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}');
}
