'use strict';

const texasSun={name:'Cinder Reach primary',pos:[0,0,0],radius:2000,atmosphere:14000,lethalRadius:13000,
 damage:10000,photosphere:true,color:'#d5e9ff',lightPos:[-31,0,-48]};
const texasWorlds=[
 {name:'Houston',pos:[45697,0,-18496],radius:4000,atmosphere:4200,lethalRadius:4100,texture:'desert',
  note:'From the ring I could see the dunes clear across the day side. The relay line ends just short of the western limb.'},
 {name:'Chisos',pos:[-18822,0,-26830],radius:1500,atmosphere:1650,lethalRadius:1575,texture:'redMoon',
  note:'I found the red world west of the primary. The dark ridges break up into separate lava beds when I fly closer.'},
 {name:'Abilene',pos:[49199,0,-26188],radius:1000,atmosphere:1100,lethalRadius:1050,texture:'blueMoon',
  note:'The little blue moon lies beyond Houston. Seen from the day side, a pale impact rim cuts across the darker crater floor.'},
 {name:'Brazos',pos:[42517,0,18517],radius:1000,atmosphere:1150,lethalRadius:1075,texture:'cobalt',
  note:'From the Sugarland berth I could see blue cloud bands on the eastern horizon. White streaks curl around the gas planet above the waste ships.'}
];
function chartedTexasWorlds(){return p.system==='Texas'&&!!p.texasWorldSurvey}
function placeTexasWorlds(restore,arrival){
 if(p.system!=='Texas'||!p.texasLaneSurvey)return;
 if(!p.texasWorldSurvey&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.texasWorldSurvey=1;
 placeTexasFields(restore,arrival);
 // The first visit acquires its native world chart after the shared wreck pass.
 if(!chartedOuterWrecks())placeOuterWrecks(restore,arrival);
 placeColdStore(restore,arrival);
 const hub=laneRoutePort('Beaumont Base').pos;
 // The existing local traffic, mining and relic encounter were laid out about
 // the old system origin. Keep them together outside the restored photosphere.
 for(const e of world){
  if(!['traffic','rock','wreck'].includes(e.kind)||V.len(e.pos)>=texasSun.atmosphere)continue;
  e.pos=V.add(hub,e.pos);if(e.home)e.home=V.add(hub,e.home);
  const known=p.localDiscoveries?.[locationKey(e)];if(known)known.position=e.pos.slice();
 }
 if(!arrival&&!(restore&&p.loc?.pos))flight.pos=V.add(hub,[0,350,800]);
 for(const w of texasWorlds){
  const body=laneRoutePort(w.name)||add('planet',w.name,w.pos.slice(),{uninhabited:true,spin:0});
  Object.assign(body,{r:w.radius,scale:w.radius,texture:w.texture,spin:0,spinRate:0,avoidRadius:w.lethalRadius+20,texasWorld:true});
 }
 add('planet',texasSun.name,texasSun.pos.slice(),{texasSun:true,vesselClass:'G8 IV white star',uninhabited:true,texture:'whiteStar',
  r:texasSun.radius,scale:texasSun.radius,avoidRadius:texasSun.atmosphere,surveyRange:texasSun.atmosphere+1350});
}
function placeTexasAtmospheres(){
 const crown=hazardZones.find(z=>z.name==='Broken Crown');
 if(crown)crown.pos=V.add(laneRoutePort('Beaumont Base').pos,crown.pos);
 for(const w of texasWorlds)hazardZones.push({name:w.name,kind:'planetary atmosphere',pos:w.pos,r:w.atmosphere,
  star:{lethalRadius:w.lethalRadius,damage:2000000}});
}
function texasPhotosphere(){
 const lon=72,lat=44,mesh=sphereMesh(lon,lat);
 mesh.surfaceAtlas=planetSurfacePath({name:texasSun.name,texture:'whiteStar'},'Texas');mesh.uv=[];
 for(let i=0;i<lon;i++)for(let j=0;j<lat;j++)
  for(const [di,dj] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])mesh.uv.push((i+di)/lon,1-(j+dj)/lat);
 for(let i=0;i<mesh.c.length;i+=3){mesh.c[i]=.88;mesh.c[i+1]=.94;mesh.c[i+2]=1}
 return mesh;
}

// Li04's two fighter slots precede its transport in the persistent salvage ledger.
registerNativeWrecks('Texas',{needs:'texasWorldSurvey',solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Last Writ',hull:'Piranha',strippedFins:true,pos:[-40071,-500,-32779],angles:[-27,45,9],
  gun:'Winchester Mk I',turret:['Gunslinger Mk I Turret',1],ordnance:[['launcher/Catapult',10,'port'],['launcher/Catapult',10,'starboard'],['countermeasure/spangle',20,'countermeasure']],
  rumor:'“A Guild pilot took two loaded rails into the northwest debris. The warrant came back to the office. The pilot never did.”',
  note:'The docket number is punched into both launcher housings. I found the same number on a brass seal tied to the empty seat.'},
 {name:'Glass Dividend',hull:'Bloodhound',strippedFins:true,pos:[-32268,-500,-45867],angles:[0,0,0],
  gun:'Usiel',turret:['Vengeance Turret',1],cargo:['Diamonds',20],ordnance:[['launcher/Wasp',5,'port'],['mine/mooring',5,'mine'],['countermeasure/spangle',20,'countermeasure']],
  rumor:'“The stone sorter at Beaumont remembers twenty diamonds. She heard the Rogue go quiet in the northern debris, five hundred metres below the plane.”',
  note:'A folded velvet sheet still has twenty little dents in it. The stones were repacked for flight in an ordinary steel chest.'},
 // The two blue cargo pods each carry ten parts on a separate clamp.
 {name:'Switch Tender',hull:'Two-pod Transport',scale:18,pos:[-35705,1000,59671],angles:[-6,-20,15],
  podPaint:'#3f6484',fixedTurrets:5,pods:[10,10],cargo:['Gate/Lane Parts',20],
  rumor:'“Our replacement field coils never made it past the southern debris field. Last time the Tender called, she was a kilometre above the traffic plane.”',
  note:'There are two blue pods. Someone painted ten white ticks beside each latch and drew a line through the tenth. The grease pencil is still on its string.'}
]);
