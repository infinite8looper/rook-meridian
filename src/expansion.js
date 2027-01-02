// A refit keeps a donor for its reactor and damage units, even when the
// yard builds a new exterior. Never infer its donor from the mesh number.
function shipyardFrame(hull){return Universe.ships[hull?.frameIndex]||hull}

/* Meridian-specific variants. Append-only indices preserve existing pilot saves. */
(()=>{
 const U=Universe;
 const variants=[
  [0,{name:'Waylark Surveyor',registry:'Waylark Surveyor',hull:145,shield:110,cargo:35,speed:102,turn:1.6,price:9800,weaponClass:3,mounts:3,livery:'#53b5b0',role:'Scout',maker:'Meridian Works'}],
  [7,{name:'Broadback Pathfinder',registry:'Broadback Pathfinder',hull:420,shield:210,cargo:110,speed:78,turn:.85,price:34000,weaponClass:5,mounts:4,livery:'#bc8d48',role:'Freighter',maker:'Meridian Works'}],
  [6,{name:'Breakwater Siege',registry:'Breakwater Siege',hull:570,shield:250,cargo:35,speed:85,turn:1.05,price:56000,weaponClass:7,mounts:5,livery:'#994b45',role:'Heavy Fighter',maker:'Meridian Works'}]
 ];
 for(const [base,stats] of variants)U.ships.push({...U.ships[base],...stats,frameIndex:base,expansion:true});
 const weapons=[
  {name:'Signal Needle',registry:'Signal Needle',kind:'pulse',tier:2,damage:8,shieldDamage:38,energy:5,rate:5,price:2100,color:'#62f8d3',projectileSpeed:820,range:850},
  {name:'Cinder Mortar',registry:'Cinder Mortar',kind:'plasma',tier:4,damage:87,shieldDamage:45,energy:24,rate:1.1,price:6200,color:'#ff9b65',projectileSpeed:420,range:1150},
  {name:'Longwatch Lance',registry:'Longwatch Lance',kind:'tachyon',tier:6,damage:48,shieldDamage:40,energy:16,rate:2.4,price:14200,color:'#bda4ff',projectileSpeed:1050,range:1400}
 ];
 for(const weapon of weapons)U.guns.push({...weapon,expansion:true});
})();

/* Regional refits reuse proven hull geometry, with distinct handling and roles. */
(()=>{
 const U=Universe,regions=['Liberty','Bretonia','Kusari','Rheinland','Border Worlds','Edge Worlds'];
 const families=[['Lantern','Liberty',5,7,'#70c5ed'],['Briar','Bretonia',8,10,'#c8af70'],['Kestrel','Kusari',11,13,'#e8799f'],['Anvil','Rheinland',14,16,'#8dbb84'],['Wayfarer','Border Worlds',20,23,'#b090de'],['Tempest','Edge Worlds',24,29,'#de815b']];
 for(const [name,region,fighter,freighter,livery] of families){
  for(const [suffix,base,stats] of [
   ['Interceptor',fighter,{hull:1.05,shield:1.12,cargo:.8,speed:1.12,turn:1.1,price:1.8}],
   ['Vanguard',fighter,{hull:1.65,shield:1.5,cargo:1.2,speed:.96,turn:.84,price:3.1}],
   ['Expedition',freighter,{hull:1.35,shield:1.35,cargo:1.25,speed:1.03,turn:.96,price:2.4}]
  ]){const b=U.ships[base],ship={...b,frameIndex:base,name:name+' '+suffix,registry:name+' '+suffix,maker:region+' frontier yards',region,livery,expansion:true,role:suffix==='Expedition'?'Freighter':suffix==='Interceptor'?'Light fighter':'Heavy fighter'};
   for(const [key,mult] of Object.entries(stats))ship[key]=key==='turn'?+(b[key]*mult).toFixed(2):Math.round(b[key]*mult);
   if(suffix==='Expedition')ship.mooring=['Anvil','Wayfarer'].includes(name)?'large':'medium';
   ship.weaponClass=Math.min(10,b.weaponClass+(suffix==='Vanguard'?2:1));ship.price=Math.max(4800,ship.price);ship.description=suffix==='Expedition'?'Long-range cargo refit with reinforced shielding and expanded stores. Its large hold rewards planned trading routes.':suffix==='Interceptor'?'Fast interception refit. Trades cargo volume for speed and a responsive helm.':'Armored escort refit. Stronger shields and heavier mounts come at the cost of turning response.';U.ships.push(ship);
  }
 }
 const beamFamilies=[
  ['Sunline','laser','#ffca63',9,8,2.4,900,12,.24,'A narrow amber thermal beam: efficient sustained hull damage.'],
  ['Ionshear','pulse','#5deeff',3,23,3.2,720,12,.38,'A broad cyan ion beam: strips shields rapidly, but does little hull damage.'],
  ['Violet Lance','tachyon','#ca95ff',42,32,12,1400,3,.3,'A long violet beam: powerful discrete shots with high reactor demand.'],
  ['Quarry','plasma','#9bff8d',17,5,4,520,8,.55,'A thick green cutting beam for mining and close-range hull damage.']
 ];
 for(const [family,kind,color,damage,shieldDamage,energy,range,rate,width,description] of beamFamilies)for(let tier of [1,4,7]){const power=1+(tier-1)*.22;U.guns.push({name:family+' '+['I','','','IV','','','VII'][tier-1],registry:family+' '+tier,kind,tier,color,damage:Math.round(damage*power),shieldDamage:Math.round(shieldDamage*power),energy:+(energy*power).toFixed(1),range,rate,projectileSpeed:100000,price:Math.round(1100+tier*tier*390),beam:true,beamWidth:width,beamLife:rate<=3?.18:.11,description,expansion:true});}
 for(let r=0;r<regions.length;r++)for(let tier of [3,6]){const kind=r%2?'neutron':'photon';U.guns.push({name:['Daybreak','Bramble','Petal','Forge','Crosswind','Ember'][r]+' '+tier,registry:'Meridian '+r+' '+tier,kind,tier,damage:18+tier*6,shieldDamage:16+tier*5,energy:6+tier*2,rate:3.3,price:900+tier*tier*270,color:['#ffc96b','#8cf8b5'][r%2],projectileSpeed:680+r*35,range:850+r*40,expansion:true,region:regions[r]});}
 const cargo=[['Survey Drones',340,0,4],['Habitat Seeds',215,1,5],['Cryogenic Cells',425,2,0],['Fusion Lattices',610,3,2],['Salvage Robotics',375,4,1],['Deepfield Sensors',690,5,3],['Medical Cultures',285,0,5],['Radiation Liners',195,3,4]];
 for(const [name,base,s,d] of cargo)U.goods.push({name,base,supply:[regions[s]],demand:[regions[d]],expansion:true,description:'Specialist expedition cargo. Produced in '+regions[s]+' and in demand in '+regions[d]+'. Compare destination quotes before loading a full hold.'});
 U.artifacts=[
 ['Meridian Lens','New York','A crystalline lens that resolves stars absent from current navigation charts.'],
 ['Tidal Archive','California','Layered ceramic plates preserve the tidal history of an ocean that no longer exists.'],
 ['Pilgrim Compass','Colorado','A compass that points toward an ancient relay rather than magnetic north.'],
 ['Choir Seed','Texas','An inert resonator bearing twelve interlocking frequency channels.'],
 ['Verdant Memory','New London','A sealed botanical memory containing extinct pollen signatures.'],
 ['Clockwork Pearl','Cambridge','Concentric shells turn without any visible bearing or power source.'],
 ['Winter Cipher','New Tokyo','A patterned alloy encodes a sequence in changes of temperature.'],
 ['Silent Bell','Hokkaido','A bell-shaped field coil suppresses nearby electronic noise.'],
 ['Cinder Tablet','New Berlin','Heat-resistant script describes an evacuation from a binary star.'],
 ['Folded Horizon','Frankfurt','An optical lattice repeats distant horizons at impossible angles.'],
 ['Wanderer Seal','Omega-3','A transit seal minted by a civilization absent from every registry.'],
 ['Last Dawn Prism','Omicron Theta','The prism retains a faint spectrum from an unknown stellar event.']
 ].map(([name,system,lore],i)=>({id:'relic-'+i,name,system,lore,base:1800+i*430}));
 for(const a of U.artifacts)U.goods.push({name:a.name,base:a.base,supply:[],demand:['Bretonia','Kusari'],artifact:true,description:a.lore+' Unique expedition recovery; its discovery remains in your archive even after sale.'});
})();

/* Append-only turret catalog keeps all previous save indices stable. */
(()=>{for(const [name,kind,color,beam] of [['Watchlight','laser','#ffc879',false],['Stormguard','pulse','#68e9ff',false],['Evening Lance','tachyon','#c99aff',true]])for(const tier of [1,3,6,9])Universe.guns.push({name:name+' Turret '+tier,registry:name+' Turret '+tier,kind,color,tier,turret:true,expansion:true,damage:8+tier*5,shieldDamage:(kind==='pulse'?3:1)*(8+tier*5),energy:3+tier*1.5,rate:beam?2:4,price:800+tier*tier*350,projectileSpeed:750,range:850+tier*25,beam,beamWidth:.22+tier*.025,beamLife:.18,description:'Independent defensive turret. Mounts only on turret hardpoints. Turret view (U) aims it.'});})();

// The gunboat plasma battery also fits civilian turret hardpoints.
for(const tier of [1,3,6,9]){
 const name='Kiln Turret '+tier;
 Universe.guns.push({name,registry:name,kind:'plasma',tier,turret:true,expansion:true,color:'#ffa66a',
  damage:16+tier*7,shieldDamage:12+tier*5,energy:6+tier*2,rate:2,price:1050+tier*tier*385,
  projectileSpeed:570,range:900+tier*24,description:'Twin magnetic chambers fire a heavy plasma slug. Allow for the slower shot when tracking a fighter across your bow.'});
}

// Civilian hulls from the Wager circuit and Bellwether ore fleet.
Universe.ships.push(
 {...Universe.ships[8],frameIndex:8,name:'Mainspring',registry:'Mainspring',model:40,maker:'Wager racing cooperative',role:'Circuit racer',yards:['Battleship Wager'],
  hull:135,shield:115,speed:129,turn:2.04,cargo:12,mounts:2,turrets:0,weaponClass:4,repairCapacity:10,price:15200,livery:'#54b8be',expansion:true,
  description:'Two outboard engines frame the narrow cockpit. Mae Hollis set the Wager record with the original airframe. You feel the turn early, but the thin armor gives you little time under fire.'},
 {...Universe.ships[10],frameIndex:10,name:'Sounder',mooring:'medium',registry:'Sounder',model:41,maker:'Bellwether ore fleet',role:'Survey transport',yards:['Bellwether Mine','Leeds'],
  hull:456,shield:205,speed:79,turn:.98,cargo:116,mounts:3,turrets:2,weaponClass:5,repairCapacity:22,price:29500,livery:'#be8050',expansion:true,
  description:'A pressure hull borrowed from the ore fleet surrounds a shock-mounted instrument deck. The receiver stands on the port boom. Quill flew the Long Measure, an early Sounder, for twenty-three years.'}
);
Universe.guns.push(
 {name:'Parting Saw',registry:'Parting Saw',yards:['Bellwether Mine','Battleship Wager'],kind:'plasma',tier:3,price:3900,
  damage:27,shieldDamage:7,energy:7,rate:4.8,range:590,projectileSpeed:100000,color:'#ffc56b',beam:true,beamWidth:.25,beamLife:.14,splitBeam:true,expansion:true,
  description:'Two orange cutting beams leave the emitter side by side and meet at the aim point. Built for severing rock faces, with short reach and little effect on shields.'},
 {name:'Gatekeeper',registry:'Gatekeeper',yards:['Battleship Wager','Battleship Blackwater'],kind:'pulse',tier:4,price:5400,
  damage:11,shieldDamage:55,energy:10,rate:3,range:1080,projectileSpeed:1020,color:'#93f9da',expansion:true,
  description:'A fast pulse projector adapted from the Wager range guns. Strip shields on a crossing target, then switch to a hull weapon.'}
);
const transitPlate={id:'greenwater-transit-plate',name:'Transit Plate',system:'Dublin',pos:[27700,705,-17800],model:41,base:4900,
 lore:'An ore pilot scribed two arcs into this brass plate. The first gives a true bearing. The second corrects for an ore load hanging off the port rail. A surveyor later pencilled in the drift of the jump hole.'};
Universe.artifacts.push(transitPlate);
Universe.goods.push({name:transitPlate.name,base:transitPlate.base,supply:[],demand:['Bretonia','Kusari'],artifact:true,description:transitPlate.lore});


// Built around the twin tow forks used by Tobin and the Greyhaven tug watch.
Universe.ships.push({...Universe.ships[10],frameIndex:10,name:'Capstan',mooring:'medium',registry:'Capstan',model:42,maker:'Greyhaven Towage',role:'Armored salvage tug',
 yards:['Leeds','Holman Outpost','Shinkaku Station'],hull:485,shield:188,speed:83,turn:1.21,cargo:85,mounts:2,turrets:2,weaponClass:5,
 repairCapacity:24,price:31800,livery:'#d89648',expansion:true,
 description:'The forward forks lock against a disabled ship while the winch takes up slack. A raised wheelhouse gives the pilot a clear view over a tow. Tobin bought the Sunday Best from his old yard when it closed.'});
Universe.guns.push(
 {name:'Towline Arc',registry:'Towline Arc',yards:['Leeds','Holman Outpost','Shinkaku Station'],kind:'pulse',tier:3,price:4100,damage:9,shieldDamage:34,
  energy:6.5,rate:4,range:480,projectileSpeed:100000,color:'#8af1cd',beam:true,beamWidth:.19,beamLife:.18,expansion:true,
  description:'A salvage arc for bleeding charge off a drifting hull before the forks touch. In a scrap the short green pulse can open a shield for the stern gunner.'},
 {name:'Shear Repeater',registry:'Shear Repeater',yards:['Cali Base','Shinkaku Station'],kind:'particle',tier:5,price:9200,damage:31,shieldDamage:21,
  energy:8,rate:4.3,range:1160,projectileSpeed:970,color:'#ffb473',expansion:true,
  description:'Shear pilots wanted a gun that could reach across a capital ship’s broadside without forcing them to fly straight. The hot orange rounds carry well across the methane field.'}
);

Universe.ships.push({...Universe.ships[10],frameIndex:10,name:'Glasswing',mooring:'medium',registry:'Glasswing',model:43,maker:'Quiet Landing Shipyard',role:'Bonded packet transport',
 yards:['Yukawa Shipyard','Shinagawa Station','Kyoto Base'],hull:590,shield:226,speed:72,turn:.88,cargo:148,mounts:3,turrets:2,weaponClass:6,
 repairCapacity:25,price:46500,livery:'#958373',expansion:true,
 description:'Eight sealed cargo pods ride a narrow pressure spine. The raised aft bridge lets the master watch every seal from her seat. The governor chartered Glass Heron, the third hull from Quiet Landing.'});
Universe.guns.push({name:'Docklight',registry:'Docklight',yards:['Yukawa Shipyard','Kyoto Base'],kind:'laser',tier:5,turret:true,price:7900,damage:23,shieldDamage:28,
 energy:7,rate:3.8,range:970,projectileSpeed:100000,color:'#eeb37f',beam:true,beamWidth:.18,beamLife:.14,expansion:true,
 description:'An amber tracking beam fitted above armored freight pods. A short pulse gives a crossing escort little time to turn away.'});
const shorePunch={id:'quiet-landing-shore-punch',name:'Night Watch Punch',system:'Honshu',pos:[20640,515,19150],model:43,base:5700,
 lore:'Four worn teeth make the old Quiet Landing night mark. The fifth tooth has been filed smooth. On the back, a fitter listed the names of workers who would have lost a day’s pay for clocking in late.'};
Universe.artifacts.push(shorePunch);
Universe.goods.push({name:shorePunch.name,base:shorePunch.base,supply:[],demand:['Bretonia','Kusari'],artifact:true,description:shorePunch.lore});

Universe.ships.push({...Universe.ships[12],frameIndex:12,name:'Lintel',registry:'Lintel',model:44,maker:'Silver Spire Works',role:'Heavy strike fighter',
 yards:['Kyoto Base','Ryuku Base'],hull:425,shield:235,speed:98,turn:1.22,cargo:32,mounts:4,turrets:1,weaponClass:7,
 repairCapacity:22,price:52800,livery:'#ac623e',expansion:true,
 description:'Silver Spire pilots built their strike craft around two armored engine beds. The low center cockpit and split nose give the pilot a view between the forward rails on a steep launch approach.'});
Universe.secondaries.push({name:'Keystone',registry:'Keystone',kind:'torpedo',tier:6,hitPoints:1405,damage:248,tracking:.21,ammoPrice:270,price:4320,
 yards:['Kyoto Base','Ryuku Base'],expansion:true,description:'A Silver Spire strike torpedo for exposed power feeds and large, slow targets. Its heavy casing trades turning ability for a harder impact.'});

Universe.ships.push({...Universe.ships[7],frameIndex:7,name:'Bale',mooring:'medium',registry:'Bale',model:45,maker:'Eisenmark Water Board',role:'Utility freighter',
 yards:['New Berlin','Holstein','Bruchsal Base'],hull:455,shield:210,speed:81,turn:.99,cargo:98,mounts:2,turrets:2,weaponClass:6,
 repairCapacity:28,price:46500,livery:'#7d9a95',expansion:true,
 description:'The water board ordered a shallow-draft freighter with three removable pressure drums and a bridge offset to port. Marta Seifert operates the Tin Kettle between the capital and Juniper Rest.'});
Universe.guns.push({name:'Pilot Light',registry:'Pilot Light',yards:['New Berlin','Holstein','Bruchsal Base'],kind:'laser',tier:4,turret:true,
 price:6400,damage:16,shieldDamage:22,energy:4,rate:5.2,range:830,projectileSpeed:100000,color:'#8ae4bd',beam:true,beamWidth:.14,beamLife:.12,expansion:true,
 description:'A fast-return green pulse turret fitted over municipal cargo drums. Its low draw leaves enough current for the freight pumps.'});
const warClaim={id:'veil-war-counterfoil',name:'Gas Fleet Counterfoil',system:'Sigma-13',pos:[20250,-650,33920],model:33,base:6400,
 lore:'An insurance receipt for the gas lighter Ilex. It lists six passengers on the outward journey. A different hand has added forty-three names to the back.'};
Universe.artifacts.push(warClaim);
Universe.goods.push({name:warClaim.name,base:warClaim.base,supply:[],demand:['Rheinland','Kusari'],artifact:true,description:warClaim.lore});

Universe.ships.push({...Universe.ships[6],frameIndex:6,name:'Morrowglass',registry:'Morrowglass',model:46,maker:'Juneau experimental works',role:'Gate interceptor',
 yards:['Juneau Shipyard','Buffalo Base'],hull:318,shield:235,speed:115,turn:1.74,cargo:19,mounts:4,turrets:0,weaponClass:8,
 repairCapacity:20,price:57800,livery:'#87729d',expansion:true,
 description:'A long instrument nose sits between two swept cooling vanes. Juneau built the first three around the emitters recovered in Texas. The Badlands yard fits the same airframe with civilian sockets.'});
Universe.guns.push({name:'Afterimage',registry:'Afterimage',yards:['Juneau Shipyard','Buffalo Base'],kind:'nomad',tier:8,price:22300,
 damage:55,shieldDamage:32,energy:17,rate:2.3,range:1080,projectileSpeed:100000,color:'#b9a3ff',beam:true,beamWidth:.44,beamLife:.23,expansion:true,
 description:'A violet beam of unknown origin, fed through a human-built capacitor. The bright trace hangs in the eye after the emitter cuts off. It draws enough current to make sustained fire difficult.'});
const wardSpool={id:'frostline-ward-spool',name:'Ward Transfer Spool',system:'Alaska',pos:[-10250,-390,-27600],model:1,base:7200,
 lore:'The medical launch lost its drive in the ice. A nurse recorded the names of the six patients who shared the infirmary with President Ivers.'};
Universe.artifacts.push(wardSpool);
Universe.goods.push({name:wardSpool.name,base:wardSpool.base,supply:[],demand:['Liberty','Kusari'],artifact:true,description:wardSpool.lore});

Universe.guns.push({name:'Rell’s Rebuttal',registry:'Rell’s Rebuttal',yards:[],missionLoot:true,kind:'laser',turret:true,tier:3,price:1830,turnRate:Math.PI/2,
 ...retailGunDamage(37.400002),powerUsage:7.78,energy:.778,rate:1/.12,range:700,projectileSpeed:700,color:'#ef7350',expansion:true,
 description:'A Concord patrol laser in a low revolving cupola. Its maker left a second set of index marks beneath the bearing cover. Milo used those marks to set tracking by hand on the night lighter.'});

Universe.guns.push({name:'Ghost Current',registry:'Ghost Current',yards:[],missionLoot:true,kind:'nomad',tier:7,price:0,
 damage:61,shieldDamage:30.5,energy:0,rate:1/.33,range:600.3*1.166,projectileSpeed:600.3,color:'#a8a1ff',expansion:true,
 description:'The Directorate hid three of these pulse guns under the fairings of ordinary Concord light fighters. Their shots register on the shield monitor before the reactor instruments show any draw.'});

Universe.guns.push({name:'Registry Light',registry:'Registry Light',yards:['Juneau Shipyard'],kind:'laser',turret:true,tier:5,price:7400,
 damage:40.4,shieldDamage:20.2,energy:12.62,rate:1/.12,range:700,projectileSpeed:700,color:'#f58663',expansion:true,
 description:'A quick red tracking laser built for the Concord trials wing. There is room for one mechanic behind the traverse motor, provided someone outside holds the access cover.'});

// Keystone is already saved as launcher 12. Append the restored retail models.
// EMP yields use the retail warhead's 40:1 energy-to-hull ratio at flight scale.
for(const [registry,kind,tier,damage,tracking,ammoPrice] of [
 ['Windstalker','homing',3,53,2.05,95],['Sunstalker','homing',7,111,2.48,225],
 ['Eraser','emp',1,1.63,2.90333,50],['Sweeper','emp',4,3.16,2.90333,110],
 ['Neutralizer','emp',7,6.97,2.90333,210]
]){
 const launcher={registry,name:Registry.launchers[registry],kind,tier,damage,tracking,ammoPrice,price:ammoPrice*16};
 if(kind==='emp')launcher.shieldDamage=+(damage*40+damage*.5).toFixed(3);
 Universe.secondaries.push(launcher);
}

// These saved gun slots follow Registry Light. Append subsequent guns below.
registerRetailTurrets(Universe.guns);

// Integral interceptor hardware can be identified by the scanner. Only the
// two portable Choir guns in the hold can survive a frontier engagement.
Universe.guns.push({registry:'Nomad Laser D19',hitPoints:6752,name:'Choir strike emitter',kind:'nomad',tier:10,
 npcOnly:true,missionLoot:true,yards:[],price:0,powerUsage:0,energy:0,rate:1,turnRate:Math.PI/2,
 ...retailGunDamage(1956),color:'#998bff',range:600,projectileSpeed:750,
 description:'Three emitters share the interceptor’s hull. Each releases one violet bolt per second.'});

Universe.guns.push({registry:'Freight train turret',hitPoints:4800,name:'Foundry carriage turret',kind:'laser',tier:5,turret:true,
 npcOnly:true,missionLoot:true,yards:[],price:0,energy:0,rate:2,
 damage:81.5*.15,shieldDamage:81.5*.075,color:'#f2c78a',range:1200,projectileSpeed:1000,turnRate:Math.PI/2,
 description:'A permanently fitted twin-axis weapon fed by the train’s industrial power bus.'});

Universe.guns.push({registry:'Transport U3 turret',hitPoints:4800,name:'Foundry pursuit carriage',kind:'laser',tier:5,turret:true,
 npcOnly:true,missionLoot:true,yards:[],price:0,energy:0,rate:2,turnRate:Math.PI/2,
 damage:40.8*.15,shieldDamage:40.8*.075,color:'#f2c78a',range:1222.2*.9,projectileSpeed:1222.2,
 description:'The fifth transport mount fires a lighter, faster bolt from the same industrial power bus.'});

Universe.guns.push({registry:'Prison liner turret',hitPoints:4800,name:'Cinder watch turret',kind:'laser',tier:5,turret:true,
 npcOnly:true,missionLoot:true,yards:[],price:0,energy:0,rate:2,turnRate:Math.PI/2,
 damage:40.8*.15,shieldDamage:40.8*.075,color:'#ffbe81',range:1222.2*.9,projectileSpeed:1222.2,
 description:'A fixed installation on the prison liner. Its gun crew covers the pressure decks and the stern approach.'});

Universe.guns.push({registry:'Liberty platform turret',hitPoints:4800,name:'Foundry perimeter turret',kind:'laser',tier:5,turret:true,
 npcOnly:true,missionLoot:true,yards:[],price:0,energy:0,rate:2,turnRate:Math.PI/2,
 damage:81.5*.15,shieldDamage:81.5*.075,color:'#ffc48b',range:1222.2*.9,projectileSpeed:1222.2,
 description:'A powered yard gun with an armored rotary carriage. Each crew covers one side of the platform.'});

Universe.guns.push({registry:'Nomad Laser D10',name:'Choir patrol emitter',kind:'nomad',tier:7,npcOnly:true,missionLoot:true,yards:[],price:0,
 hitPoints:2632,powerUsage:0,energy:0,rate:1/.33,...retailGunDamage(232.300003),color:'#a8a1ff',range:600,projectileSpeed:750,turnRate:Math.PI/2,
 description:'The city patrol fits three of these emitters. Each fires a violet pulse from a fixed hull socket.'});

const sphereTowerGuns={};
for(const [site,registry,name,hull,speed,life,delay,color,description] of [
 ['wall','lair_turret01','Choir wall emitter',176.699997,1509.400024,2.65,.17,'#86c8ff','A recessed swivel covers one face of the generator trench. The wall behind its cradle limits the barrel’s elevation.'],
 ['city','nomad_dyson_turret01','Choir citadel emitter',530,1500,2,.5,'#a8a1ff','Eight independent guns cover the terraces and underside of a city platform. A gunner can continue firing after another emplacement falls.'],
 ['polar','lair_turret02','Choir twin perimeter emitter',88.300003,1509.400024,2.65,.17,'#86c8ff','The polar perimeter mounts a pair of emitters on one traversing carriage.']
]){
 const gun={registry,name,description,...retailGunDamage(hull),turret:true,npcOnly:true,missionLoot:true,kind:'nomad',
  hitPoints:50580,tier:10,powerUsage:0,energy:0,yards:[],price:0,projectileSpeed:speed,range:speed*life,refire:delay,rate:1/delay,turnRate:Math.PI/2,color};
 gun.index=Universe.guns.length;Universe.guns.push(gun);sphereTowerGuns[site]=gun;
}

const lanternLightEmitter=Universe.guns.find(g=>g.registry==='Stealthblade Mk I');
Universe.guns.push({...lanternLightEmitter,registry:'rh_gun01_mark01_m3',name:lanternLightEmitter.name+' (light)',tier:3,
 ...retailGunDamage(33.200001),hitPoints:750,powerUsage:12.45,energy:1.245,price:0,npcOnly:true,missionLoot:true,yards:[],index:Universe.guns.length});
