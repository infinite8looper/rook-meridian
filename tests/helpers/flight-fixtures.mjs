import {game} from './legacy-game.mjs';

export function warrant(run,kind){run(`world=[];p.mission={source:'job',system:p.system,employer:'Liberty Police, Inc.',step:0,n:0,def:{title:'Warrant',system:p.system,reward:2500,targetFaction:'Liberty Rogues',steps:[{kind:'${kind}',timeLimit:150,text:'Warrant target'},{kind:'dock',targetName:'Return port',text:'Return for payment'}]}};buildStage(false);`)}

export const npcPortFixture=`world=[];let port=add('station','Dock',[0,0,0],{r:50}),other=add('station','Elsewhere',[0,0,4000],{r:50}),trader=add('traffic','Merchant',[0,0,-150],{r:6,model:0,yaw:0,pitch:0,roll:.2,vel:[0,0,30],cargo:{Water:7}});trader.routeDestination=port.id;startNpcPortVisit(trader,port);`;

export function legacyPassageGame(){
 const run=game();
 run(`delete p.builtGateSurveys;delete p.jumpHoleSurveys;
  p.loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};spawnLocal(true);`);
 return run;
}

export function takeRecovery(run,variant){
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';let offer;
 for(boardSeed=0;!offer&&boardSeed<800;boardSeed++)offer=jobs().find(j=>j.kind==='Salvage'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.recovery,actor=r=>world.find(e=>e.recoveryRole===r&&!e.dead),cases=()=>world.filter(e=>e.recoveryCase!==undefined&&!e.dead);
 const approach=()=>{flight.pos=V.add(obj().pos,[0,0,-300]);focusId=obj().id;scanTarget();flight.pos=V.add(obj().pos,[0,0,-1800]);updateRecovery(.1)};
 const pull=e=>{focusId=e.id;flight.pos=V.add(e.pos,[0,0,-42]);collect(true);updateSalvageTractor(2)};
 const kill=e=>hurt(e,1e6,1e6,'laser');`);
}

export function openDisposal(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Contraband destruction'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();if(offer.system!==p.system)arrive(offer.system);
 const s=p.mission.disposal,initial=obj(),contracts=p.contracts;
 flight.pos=s.sites[0].slice();updateDisposal(.1);updateDisposal(20);
 flight.pos=s.sites[1].slice();updateDisposal(80);
 if(s.trace!==20||s.phase!=='hold')throw Error('Trace advanced outside relay coverage');
 buildStage(false);flight.pos=s.sites[0].slice();updateDisposal(44);
 const picket=disposalShip('picket0');if(picket.dead||s.phase!=='intercept')throw Error('Missing lookout');
 flight.pos=s.sites[1].slice();updateDisposal(.1);const carrier=disposalShip('carrier');
 function shootHull(e){hurt(e,1e6,1e6,'laser')}
 function inspect(e){focusId=e.id;flight.pos=V.add(e.pos,[0,20,0]);scanTarget()}
 function shootCase(e){const axis=V.basis(e.yaw,e.pitch,e.roll)[e.variant===1?1:2],start=V.sub(e.pos,V.mul(axis,12));fireBeam(start,axis,{range:24,damage:100,beamLife:.3,beamWidth:.1,color:'#fff'},0)}
 `);
}

export const furnaceAreaSetup=`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const zone=key=>furnaceAreas.find(a=>a.key===key);
 const stand=area=>{for(let i=0;i<4000;i++){const r=seeded(area.key+i),reach=Array.isArray(area.size)?Math.max(area.size[0],area.size[2]):area.size;
  const pos=V.add(area.center,[(r()-.5)*2*reach,0,(r()-.5)*2*reach]);
  if(furnaceAreaAt(pos)===area&&dist(pos,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+1500&&!world.some(e=>!e.dead&&dist(e.pos,pos)<(e.r||0)+900))return pos}throw Error('No clear fix in '+area.key)};`;
