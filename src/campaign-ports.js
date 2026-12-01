'use strict';
function campaignPortRecords(){return (p.campaignPorts||[]).filter(o=>o.system===p.system)}
function campaignDockTarget(stage){let port=world.find(e=>e.name===stage.targetName&&['station','planet'].includes(e.kind));if(port)return port;
 if(stage.carrier&&stage.targetName){p.campaignPorts=p.campaignPorts||[];if(!p.campaignPorts.some(o=>o.system===p.system&&o.name===stage.targetName))p.campaignPorts.push({name:stage.targetName,system:p.system,type:'station',owner:'The Order',carrier:true});
  let position=forwardPoint(550,70,10);for(let i=0;i<50&&world.some(e=>['station','planet','rock'].includes(e.kind)&&dist(e.pos,position)<e.r+120);i++)position=V.add(position,[130,55,90]);
  return add('station',stage.targetName,position,{carrier:true,owner:'The Order',model:37,scale:18,r:65});
 }
 // An unnamed rendezvous may use the local port; a missing named one must remain unresolved.
 return stage.targetName?null:world.find(e=>e.kind==='station');
}
