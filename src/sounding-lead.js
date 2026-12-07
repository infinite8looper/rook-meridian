'use strict';

// Release CD CAB1, rh_battleship.cmp root frame and four rh_turret CMPs.
// For the equipment only, positive Z below points through the muzzle.
const soundingGunModels=[
 {pivot:[-0.0195,3.4593,-8.1602],muzzles:[[0.0615,2.6939,18.7204],[-4.6714,-0.0022,18.7204],[4.8417,-0.0022,18.7204]],width:6.8},
 {pivot:[-0.063,2.2887,-5.4944],muzzles:[[-3.8475,-0.0005,13.0617],[4.0587,-0.0005,13.0617]],width:4.2},
 {pivot:[-0.0008,1.3007,-3.0613],muzzles:[[-2.1851,-0.0217,7.3129],[2.2298,-0.0217,7.3129]],width:2.4},
 {pivot:[-1.0315,1.2557,-1.6816],muzzles:[[0.0043,-0.0096,5.8763]],width:1.6}
].map((shape,i)=>({...shape,name:'Sounding Lead R'+(i+1)+' turret',kind:'laser',color:'#d9a775',hitPoints:12312,
 refire:.5,muzzle:1222.199951,lifetime:.9,range:1222.199951*.9,turnRate:Math.PI/2,...retailGunDamage([52.099998,79,79,158][i])}));
const soundingFlak={...soundingGunModels[3],name:'Sounding Lead flak turret',kind:'missile',muzzle:83.300003,motorAccel:166.666702,
 motorBurn:1,lifetime:5,range:83.300003*5+166.666702*4.5,fuse:.5,blast:2,warheadEnergy:0};
const soundingLayout={bounds:[[-97.1886,-106.0062,-498.2392],[97.1928,106.0061,301.9222]],mounts:[
 ['r101',1,'R1-01',[0.0524,16.1147,-335.6249],[0,1.0,0],[0,0,-1.0],[-150,150]],
 ['r102',1,'R1-02',[0.0524,42.8954,145.3427],[0,1.0,0],[0,0,1.0],[-110,110]],
 ['r103',1,'R1-03',[0.0524,-100.0127,84.0646],[0,-1.0,0],[0,0,1.0],[-95,95]],
 ['r104',1,'R1-04',[0.0524,-100.0127,-79.6525],[0,-1.0,0],[0,0,-1.0],[-95,95]],
 ['r201',2,'R2-01',[-40.7266,-85.0643,-257.1897],[0,-1.0,0],[-1.0,0,0],[-70,60]],
 ['r202',2,'R2-02',[40.894,-85.0643,-257.1897],[0,-1.0,0],[1.0,0,0],[-60,70]],
 ['r203',2,'R2-03',[45.6554,21.5034,-202.3772],[0,1.0,0],[1.0,0,0],[-70,95]],
 ['r204',2,'R2-04',[-45.7286,21.5034,-202.3772],[0,1.0,0],[-1.0,0,0],[-95,70]],
 ['r301',3,'R3-01',[-97.0884,24.1309,-72.5361],[-1.0,0,0],[0,0,-1.0],[-175,175]],
 ['r302',3,'R3-02',[-97.0884,24.1309,82.0713],[-1.0,0,0],[0,0,1.0],[-175,175]],
 ['r303',3,'R3-03',[97.184,24.1308,-72.5361],[1.0,0,0],[0,0,-1.0],[-175,175]],
 ['r304',3,'R3-04',[97.184,24.1309,82.0713],[1.0,0,0],[0,0,1.0],[-175,175]],
 ['r305',3,'R3-05',[50.9592,-48.0835,-465.0734],[0,0,-1.0],[1.0,0,0],[-90,90]],
 ['r306',3,'R3-06',[-52.8421,-48.0835,-465.0735],[0,0,-1.0],[-1.0,0,0],[-90,90]],
 ['r401',4,'R4-01',[-77.5514,-87.7658,-39.5462],[-0.7313,-0.682,0],[0,0,-1.0],[-175,175]],
 ['r402',4,'R4-02',[-77.5514,-87.7658,45.2024],[-0.7313,-0.682,0],[0,0,1.0],[-175,175]],
 ['r403',4,'R4-03',[77.6141,-87.7658,45.2025],[0.7254,-0.6884,0],[0,0,1.0],[-175,175]],
 ['r404',4,'R4-04',[77.6141,-87.7658,-39.5461],[0.7254,-0.6884,0],[0,0,-1.0],[-175,175]],
 ['r405',4,'R4-05',[0.0524,73.9569,99.1032],[0,0.9135,0.4067],[0,0.4067,-0.9135],[-135,135]],
 ['r406',4,'R4-06',[0.0524,73.8646,-95.6943],[0,0.9205,-0.3907],[0,0.3907,0.9205],[-135,135]],
 ['r407',4,'R4-07',[0.0524,34.1504,260.5084],[0,0.8988,0.4384],[0,-0.4384,0.8988],[-360,360]]
].map(([key,n,label,origin,up,forward,yaw])=>({key,type:n+4,label,origin,up,forward,yaw,turret:true,prow:key==='r305'||key==='r306',
 spec:key==='r402'||key==='r403'?soundingFlak:soundingGunModels[n-1]}))};

function soundingFirePoint(origin,lead,target){
 const vel=target.vel||[0,0,0];
 if(target===flight&&V.dot(vel,vel)<10)return lead;
 const spread=Math.sqrt(Math.random())*3*Math.PI/180;
 if(spread<=.01)return lead;
 const frame=lookAt(origin,lead).basis,a=Math.random()*2*Math.PI;
 const offset=V.add(V.mul(frame[0],Math.cos(a)),V.mul(frame[1],Math.sin(a)));
 return V.add(lead,V.mul(offset,dist(origin,lead)*Math.tan(spread)));
}

function restoreSoundingRounds(run){
 if(!run.pursuitRounds)return;
 const gunner=expeditionShip('pursuit');
 bolts=bolts.filter(b=>!b.tidalPursuitGun);
 for(const shot of run.pursuitRounds){
  const spec=soundingLayout.mounts.find(m=>m.key===shot.mount)?.spec;if(!spec)continue;
  const target=shot.victimRole==='ferry'?laneRoutePort(ferryName):expeditionShip(shot.victimRole);
  bolts.push({...shot,pos:shot.pos.slice(),vel:shot.vel.slice(),source:gunner?.id,victim:target?.id,
   ...(spec.blast?{warhead:spec}:{gunSpec:spec})});
 }
 delete run.pursuitRounds;
}
