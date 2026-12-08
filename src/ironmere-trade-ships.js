'use strict';

// Br02/Bowex1 runs at D4. Bowex shares the corporate Startracker/Starflier
// escorts, but supplies its own Clydesdale freighter to this encounter.
const ironmereBowex='Border World Exports';
const ironmereBowexFreighter={hull:'Clydesdale',frame:2200,armor:1.601613,shield:821,type:'Positron',
 powerPlant:texasNpcPower,guns:[['Adv. Starbeam',3]],turret:'Adv. Starbeam Turret',noDisruptor:true,mines:20};
const ironmereBowexTransport={registry:'Two-pod Transport',name:'Two-pod Transport',role:'Transport',
 model:Models.names.indexOf('Two-pod Transport'),speed:80,cargo:1000000,mounts:0,turrets:5,weaponClass:5,powerPlant:texasNpcPower};

function ironmereTradeShip(route,pos,slot,seat){
 const carrier=seat<route.carriers,senior=!carrier&&route.senior&&seat===route.carriers;
 let e;
 if(carrier&&route.freightKind==='transport'){
  // co_alg_ge_transport_d4 uses transport_small. Its five turrets are the
  // same corporate battery as the large transport, but it has only two pods.
  e=createRegionalTransport(ironmereBowex,pos,slot);
  e.model=ironmereBowexTransport.model;e.vesselClass=ironmereBowexTransport.name;e.npcHull=ironmereBowexTransport;
 }else{
  const fit=carrier?ironmereBowexFreighter:senior?greyhavenEscortFit:hudsonEscortFit;
  e=fitSaffronFighter(route.fleet,ironmereBowex,pos,slot,fit);
  if(carrier){
   e.turretLoadout=Array(4).fill(e.turretLoadout[0]);
   e.personality='merchant';
  }
 }
 e.ironmereJob=carrier?route.freightKind+'_job':senior?'escort_leader_job':'escort_job';
 e.pilotLevel=carrier||senior?4:3;
 // These encounters have patrol_path guides, which receive no market goods.
 e.cargo={};
 return e;
}
