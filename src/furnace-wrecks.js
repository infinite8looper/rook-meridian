'use strict';

// The Rift-11 survey preserves the ten retail BW04 hull fixes and the four sealed holds.
// An empty seat in this register is still a physical ship a pilot can identify and log.
const furnaceWrecks=[
 {name:'Glass Dividend',hull:'Hammerhead',pos:[8469,-100,13986],angles:[30,50,30],gun:'GOLDEN BLADE',turret:['Gunslinger Mk I Turret',1],warheads:10,cargo:['Diamonds',20],legacy:'Derelict prospecting vessel',
  rumor:'“The hunter had a warrant for a prospector. Why take twenty diamond sleeves on an arrest? Try below the plane on the southeast rim.”',
  note:'A warrant is still clipped to the board. The charges box is blank. There are twenty occupied sleeves and somebody has scratched the word ordinary off the gun cases.'},
 {name:'Widow’s Penny',hull:'Hammerhead',pos:[-9669,0,12749],angles:[40,30,100],
  rumor:'“One hunter came down on the southwest rim with her wingtip pointing north. The salvage crew took the radios and left the pilot’s tin.”',
  note:'A tea tin tied to the seat rail has a child’s drawing wrapped around it. The glass in the lid has gone smoky. I left the wire tied.'},
 {name:'Overtime',hull:'Hammerhead',pos:[-15834,-100,-867],angles:[30,0,90],
  rumor:'“My father was on the Overtime. They dropped below the west rim so their next shift would inherit a clean chart.”',
  note:'No rails left. Grease-pencil marks on the inside of the canopy count four shifts. There is a fifth mark, barely started.'},
 {name:'Punch Clock',hull:'Falcon',pos:[-14837,0,3465],angles:[-20,90,0],
  rumor:'“Our first company frame is on the west rim. It used to carry sample cages. Count the missing brackets if you find it.”',
  note:'The sample cages were unscrewed. Somebody lined up every washer on the deck and put the bolts back through the holes.'},
 {name:'One Carat',hull:'Falcon',pos:[4244,100,15177],angles:[50,0,30],gun:'Flashpoint',cargo:['Diamonds',1],
  rumor:'“The foreman swears every company sleeve went out full. Fly a hundred metres high on the south rim and read the One Carat’s scale for yourself.”',
  note:'A single stone, separately wrapped. There is a pencilled price on the paper and a second, smaller number under it. The scale was inspected the morning they left.'},
 {name:'Little Mercy',hull:'Centurion',pos:[-4469,0,15251],angles:[45,0,40],gun:'Salamanca 1',turret:['Angelito Mk I Turret',1],cargo:['Diamonds',20],
  rumor:'“The pilot on the south rim bought twenty ration tins before that last flight. The tins came back much heavier than they left.”',
  note:'Twenty stones in twenty ration tins. The lids have little pull tabs folded out for gloved hands. The one that says peaches is dented.'},
 {name:'Crooked Acre',hull:'Stiletto',pos:[15031,0,6285],angles:[50,40,45],gun:'Natterturn',turret:['Natter Turret',1],cargo:['Diamonds',20],
  rumor:'“There were four Legion birds. Only the one on the east rim still had a payable claim. The others had already stripped for the trip home.”',
  note:'Heat has polished one side of the survey stakes. The claimant signed the cargo slip with an X. The witness wrote her name out carefully underneath.'},
 {name:'Shoe Leather',hull:'Stiletto',pos:[-2124,0,16243],angles:[80,0,60],
  rumor:'“The one standing almost on its nose south of the furnace had a boot nailed to the dash. Never asked the pilot why.”',
  note:'A piece of boot leather takes the rattle out of the instrument tray. An engineer could sell a fix like that. She left the pattern right here.'},
 {name:'Tin Thimble',hull:'Stiletto',pos:[-7267,0,13847],angles:[40,50,23],
  rumor:'“West of the south claim, look for a low-wing frame leaning into the sun. She sewed her own pressure mitts.”',
  note:'The left stick is wrapped in sail thread. Fine crossed stitches where a left thumb would wear through. The rails outside are bare.'},
 {name:'Short Measure',hull:'Stiletto',pos:[-13191,0,9035],angles:[80,0,0],
  rumor:'“Short Measure went quiet southwest of the star. The crew who weighed her last cargo still set an extra mug out.”',
  note:'The drinking hose ends in a tin mug screwed to the sidewall. The inventory says one mug short. I could settle that argument if anybody still cares.'}
];

function chartedFurnace(){return p.system==='Omega-11'&&chartedOuterWrecks()}
// Keep the expansion's mission space by the station. All surveyed separations
// and headings are preserved with one translation from the retail chart.
const furnacePoint=([x,y,z])=>[x+15637,y,z+15599];
const furnaceSun={pos:furnacePoint([-1,0,0]),radius:2000,atmosphere:20000,lethalCenter:furnacePoint([-230,0,533]),lethalRadius:15000,color:'#ff942f',giant:true};
const furnacePorts=[['Solarius Station',-15637,-15599,0],['Freital Base',-25883,-2486,0],
 ['gate:Stuttgart',13134,-24724,120],['hole:Stuttgart',-3379,-28416,135],['hole:Dresden',19958,-20323,90],
 ['hole:Omega-41',-25188,10107,0],['hole:Omega-5',-27354,-7822,-90],['hole:Omega-7',-24305,-13709,180]];
function placeFurnaceChart(restore,arrival){
 world=world.filter(e=>!(e.kind==='rock'&&/^Asteroid \d+$/.test(e.name)));
 for(const [name,x,z,yaw] of furnacePorts){
  const port=laneRoutePort(name);if(!port)continue;
  port.pos=furnacePoint([x,0,z]);port.yaw=yaw*Math.PI/180;
  const known=p.localDiscoveries?.[locationKey(port)];if(known)known.position=port.pos.slice();
 }
 // A pilot already outside the old terminal can complete that approach before the larger quay enters the chart.
 if(p.diamondHarborChart||!restore||arrival||p.port||!p.loc){
  p.diamondHarborChart=1;
  Object.assign(laneRoutePort(diamondHarbor.name),{saffronTerminal:diamondHarbor.number+1,r:diamondHarbor.radius+66,scale:1});
 }
 placeFurnaceMiner();placeFurnaceWatch();
 for(const [key,position] of Object.entries(p.furnaceDiamonds||{}))spawnFurnaceDiamond(key,position);
 const home=laneRoutePort('Schutz');
 home.pos=furnacePoint([-14162,0,-15620]);home.r=home.scale=1000;home.texture='volcanic';
 // A ring aimed straight at the station occupies its east freight socket.
 // Keep the same orbital radius, rotated clear of both the quay and the
 // inbound diamond run. Grandfather pilots already on the old approach.
 if(p.furnaceEastClear||!restore||arrival||p.port||!p.loc){
  p.furnaceEastClear=1;
  home.landingRing=V.add(home.pos,V.mul([-.6,0,.8],home.r+80));
 }
 const known=p.localDiscoveries?.[locationKey(home)];if(known)known.position=home.pos.slice();
 // The uninhabited world's limb skirts its flight-chart fix. The planet extends above traffic, opposite the inhabited world's southern hemisphere.
 add('planet','Tallow Crown',furnacePoint([-5634,43400,24624]),{r:38000,scale:38000,texture:'desert',uninhabited:true,polarBasis:V.basis(0,-.31,.19)});
}

function placeFurnaceMiner(){
 const rad=Math.PI/180,name='Wire Saint';
 const face=add('rock','Wire Saint lava face',furnacePoint([-12115,-40,16539]),{
  walkerOutcrop:true,walkerFace:'furnace',walkerGeology:'lava',geologySeed:'Wire Saint face',ore:0,hp:Infinity,
  r:30,scale:30,model:18,yaw:-77*rad,shelfPitch:172*rad,roll:143*rad,spin:0});
 const rig=add('traffic',name,furnacePoint([-12266,0,16532]),{
  furnaceMiner:true,walkerRig:104,walkerFaceId:face.id,walkerMineral:'Diamond',vesselClass:'Excavator',
  faction:'Daumann Heavy Construction',structure:true,yardBattery:true,model:0,scale:1,r:180,yaw:-Math.PI/2,
  health:10000,maxHealth:10000,shield:0,gunIndex:reliefGunIndex(true),retaliating:!!p.walkerAggression?.[name]});
 rig.cutterSeats=walkerCutSeats(rig,face);
}

const furnaceRockCut=(x,z,yaw,length)=>({pos:furnacePoint([x,0,z]),basis:V.basis(yaw*Math.PI/180),half:[200,200,length/2]});
const northCut=furnaceRockCut(3587,-24270,91,17000),westCut=furnaceRockCut(-8852,-22767,-70,9000);
const furnaceFields=[
 ['Split Anvil',15690,-22312,[7000,2000,13000],50,'fragment',[[19959,-20330,500],[12893,-24521,1200]], [northCut]],
 ['Penny Shelf',-5682,-25450,[8000,2000,5000],15,'fragment',[[-3389,-28393,500]],[northCut,westCut]],
 ['Widow Shelf',-23848,-8558,[5000,2000,10000],-20,'fragment',[[-25886,-2483,500],[-27358,-7826,500],[-24306,-13668,500]],[]],
 ['Cobbler Shelf',-24886,12851,[5000,2000,8000],5,'south fragment',[[-25187,10112,500]],[]],
 ['Cinder Assay',-239,230,[18000,1000,18000],0,'furnace lava',[[-230,533,15000]],[]]
].map(([field,x,z,axes,angle,pattern,clear,cuts])=>{
 const lava=pattern==='furnace lava',a=angle*Math.PI/180;
 return {field,pos:furnacePoint([x,0,z]),axes,cos:Math.cos(a),sin:Math.sin(a),r:Math.max(...axes),pattern,cell:lava?300:400,
  reach:lava?1600:1400,empty:.4,clear:clear.map(([x,z,r])=>({pos:furnacePoint([x,0,z]),r})),cuts,lava};
});
function furnaceClearing(site,pos,r){
 if(site.field==='Widow Shelf'&&packetChannel(furnacePackets[2],pos,r))return true;
 return site.clear.some(gap=>dist(gap.pos,pos)<gap.r+r)||site.cuts.some(cut=>{
  const offset=V.sub(pos,cut.pos);
  return cut.half.every((n,i)=>Math.abs(V.dot(offset,cut.basis[i]))<=n+r);
 });
}
const furnaceShadow={pos:furnacePoint([-16277,0,-17134]),basis:V.basis(25*Math.PI/180,9*Math.PI/180,-3*Math.PI/180),axes:[800,800,2000]};
function inFurnaceShadow(pos){
 const rel=V.sub(pos,furnaceShadow.pos);
 return Math.hypot(...furnaceShadow.basis.map((axis,i)=>V.dot(rel,axis)/furnaceShadow.axes[i]))<1;
}
function placeFurnaceFields(){
 hazardZones=[
  {name:'Furnace exposure',kind:'radiation',pos:furnacePoint([-124,0,388]),r:40000,dose:.18,furnaceDose:true},
  {name:'Inner exposure belt',kind:'radiation',pos:furnacePoint([-243,0,513]),r:21000,dose:2.64,furnaceDose:true},
  {name:'Red giant',kind:'stellar atmosphere',pos:furnaceSun.pos,r:furnaceSun.atmosphere,star:furnaceSun}
 ];
 for(const site of furnaceFields){
  hazardZones.push({name:site.field,kind:'asteroid field',pos:site.pos,r:site.r,cos:site.cos,sin:site.sin,axes:site.axes,surveyField:site,site});
  if(!site.lava)hazardZones.push({name:site.field,kind:'radiation',pos:site.pos,r:site.r,cos:site.cos,sin:site.sin,axes:site.axes,dose:.06,furnaceDose:true});
 }
 // A launch stays inside the station's screened approach until it clears the guide lights.
 const port=laneRoutePort('Solarius Station');
 if(port){
  const berth=berthFrame(port),screen={start:berth.inside,end:V.add(berth.exit,V.mul(berth.axis,320)),r:54};
  for(const z of hazardZones)if(z.furnaceDose)z.launchScreen=screen;
 }

}
function updateFurnaceDrift(dt){
 const site=furnaceFields.find(s=>zoneDepth(s,flight.pos)>0&&!furnaceClearing(s,flight.pos,0));
 const prior=flight.furnaceDrift;
 if(prior?.site!==site&&prior){for(const piece of prior.pieces)if(piece.entity)piece.entity.dead=true;delete flight.furnaceDrift}
 if(!site)return;
 const group=flight.furnaceDrift??={site,pieces:[]},old=group.pieces;
 const pieces=driftingFragments(old.slice(),dt,site.field,site.lava?20:10,site.lava?120:150,10,site.lava?3:2);
 for(const [i,piece] of pieces.entries()){
  if(piece===old[i]){
   if(piece.entity&&!piece.entity.dead){piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll}
   continue;
  }
  if(old[i]?.entity)old[i].entity.dead=true;
  if(!zoneDepth(site,piece.pos)||furnaceClearing(site,piece.pos,piece.size)||world.some(e=>!e.dead&&['wreck','station','gate','hole','rock','planet'].includes(e.kind)&&dist(e.pos,piece.pos)<e.r+piece.size+2))continue;
  const vein=site.lava&&seeded(site.field+'/'+piece.pos.join('/'))()<1/6;
  const oreKey=vein?'Cinder Assay/drift/'+flight.pos.map(v=>Math.floor(v/120)).join('/')+'/'+i+'/'+piece.cycle:null;
  if(oreKey&&p.spireMined?.[oreKey])continue;
  piece.entity=add('rock',vein?'Diamond-bearing clinker':site.lava?'Loose furnace clinker':'Drifting planetary fragment',piece.pos,{
   fieldRock:true,furnaceFragment:true,spireStone:oreKey,walkerGeology:site.lava?'lava':'ore',model:(i+3*piece.cycle)%24,
   r:piece.size,scale:piece.size,yaw:piece.yaw,shelfPitch:piece.roll,ore:vein?1:0,good:vein?'Diamonds':null});
 }
 group.pieces=pieces;
}

function spawnFurnaceDiamond(key,pos){
 return add('salvage','Diamonds fragment',pos.slice(),{good:'Diamonds',r:3,scale:2,furnaceVein:key});
}
function releaseFurnaceDiamond(rock){
 const key=rock.spireStone;
 (p.furnaceDiamonds??={})[key]=rock.pos.slice();spawnFurnaceDiamond(key,rock.pos);save();
}
