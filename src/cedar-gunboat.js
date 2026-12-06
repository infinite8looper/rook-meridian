'use strict';

// MSN09_Nomad_Kusari_Gunboat equips three K4 carriages and the fixed K5 bow gun.
const midwatchTurret={...cedarMainGun,name:'Midwatch defense turret'};
const midwatchBowGun={name:'Midwatch bow gun',kind:'laser',color:'#efac79',hitPoints:81024,
 muzzle:500,lifetime:2,range:1000,refire:.5,turnRate:Math.PI/2,...retailGunDamage(815)};

cedarGunLayouts.gunship={
 bounds:[[-8.704,-8.236,-26.479],[8.704,10.945,24.69]],size:.075,
 mounts:[
  {key:'k401',label:'K4-01',spec:midwatchTurret,origin:[-2.906,1.179,-13.279],up:[-1,0,0],forward:[0,0,-1],yaw:[-170,140],turret:true},
  {key:'k402',label:'K4-02',spec:midwatchTurret,origin:[2.909,1.179,-13.279],up:[1,0,0],forward:[0,0,-1],yaw:[-140,170],turret:true},
  {key:'k403',label:'K4-03',spec:midwatchTurret,origin:[0,2.6,13.529],up:[0,1,.017],forward:[0,-.017,1],yaw:[-20,20],turret:true},
  {key:'k501',label:'K5-01',spec:midwatchBowGun,origin:[0,3.747,-18.854],up:[0,1,0],forward:[0,0,-1],yaw:[0,0],fixed:true}
 ]
};
