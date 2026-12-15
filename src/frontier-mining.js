'use strict';

// Native mining fields of the frontier systems and of the three house systems
// that fly a surveyed chart. Every row is one surveyed
// lootable zone: its fix, half-axes or radius and heading, the commodity a
// mobile rock releases, the yield range, the mining difficulty (one loaded rock
// in that many) and the mobile rocks kept around the pilot as [count, radius,
// top speed, top spin]. `host` names an older field that already fills the same
// volume. `cells` is [cube size, fill distance, empty share] for a field that
// streams its own barren static rock. `by` marks a zone another file implements.
// Keep the ice traffic outside the approach. This includes the wing
// position and the turn from the station door to the last relay.
function glassAnchorChannel(pos,r){
 if(!mailChart())return false;
 const landing=riftLanes[0].rings.at(-1);
 return segmentGap([landing[0],0,landing[1]],[-17702,30,-15510],pos)<230+r;
}

const frontierMining={
 'Omega-3':{chart:()=>!!p.riftSurvey,fields:[
  {field:'Wick Sound ice cloud',host:'Wick Sound ice cloud',zone:'zone_bw01_graham_ice_asteroid_field',pos:[-38660,0,5199],axes:[24000,4000,12000],angle:-65,good:'Water',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ice'},
  {field:'Cold Lathe',zone:'zone_bw01_wilkes_ice_asteroid_field',pos:[22652,0,-15504],axes:[15000,5000,15000],good:'Water',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ice',cells:[400,1600,.5]},
  {field:'Needlework',excluded:glassAnchorChannel,zone:'zone_bw01_burgess_ice_crystal_field',pos:[-19842,0,-29336],axes:[13000,5000,15000],good:'Water',yield:[1,1],difficulty:2,mobile:[10,150,15,3],rock:'ice',cells:[400,1500,.5]},
  {field:'Sootfall',zone:'zone_bw01_coombe_carbon_asteroid_field',pos:[0,0,35978],axes:[17000,8000,16000],good:'Hydrocarbons',yield:[1,1],difficulty:3,mobile:[10,150,15,3],rock:'carbon',cells:[400,1400,.3]},
  {field:'Lampblack Reach',zone:'zone_bw01_roth_carbon_asteroid_field',pos:[27779,0,22140],axes:[12000,7000,14000],good:'Hydrocarbons',yield:[1,1],difficulty:4,mobile:[10,150,15,3],rock:'carbon',cells:[400,1300,.2]}
 ]},
 'Omega-7':{chart:()=>false,fields:[
  {field:'Union claim',zone:'zone_bw03_img_mining_area',by:'src/walker-survey.js'},
  {field:'Silversmith claim',zone:'zone_bw03_kruger_mining_area',by:'src/walker-survey.js'},
  {field:'East Furnace claim',zone:'zone_bw03_daumann_mining_area',by:'src/walker-survey.js'},
  {field:'Copperwash pocket',zone:'zone_bw03_fursten_gas',by:'src/walker-survey.js'}
 ]},
 'Omega-11':{chart:()=>false,fields:[{field:'Cinder Assay',zone:'zone_bw04_riemen_von_rohe',by:'src/furnace-wrecks.js'}]},
 'Sigma-13':{chart:()=>chartedVeil(),fields:[
  {field:'Rivet Shoal',zone:'zone_bw05_yanagi_debris_field',pos:[-24025,0,6189],radius:8000,good:'Scrap Metal',yield:[1,1],difficulty:2,mobile:[10,125,10,5],rock:'scrap',cells:[400,1400,.8]},
  {field:'Ledger Shoal',zone:'zone_bw05_yanagi_pocket_debris_field',pos:[-11799,0,18567],radius:8000,good:'Scrap Metal',yield:[1,1],difficulty:2,mobile:[10,150,10,5],rock:'scrap',cells:[400,1600,.7]}
 ]},
 'Tau-23':{chart:()=>true,fields:[
  {field:'Greenstone south seam',host:'Niobium seam',zone:'zone_bw08_niobium1',pos:[-1130,0,-22248],radius:3000,good:'Niobium',yield:[1,1],difficulty:4,mobile:[30,120,15,3],rock:'ore'},
  {field:'Greenstone east seam',host:'Niobium seam',zone:'zone_bw08_niobium2',pos:[-3859,0,-14468],radius:3000,good:'Niobium',yield:[1,1],difficulty:4,mobile:[30,120,15,3],rock:'ore'},
  {field:'Greenstone west seam',host:'Niobium seam',zone:'zone_bw08_niobium3',pos:[-6588,0,-19399],radius:2000,good:'Niobium',yield:[1,1],difficulty:4,mobile:[30,120,15,3],rock:'ore'},
  {field:'Beryl works seam',host:'Beryllium seam',zone:'zone_bw08_beryllium',excluded:excavatorMoorOccupied,pos:[9164,0,20963],radius:4000,good:'Beryllium',yield:[1,1],difficulty:4,mobile:[30,120,15,3],rock:'ore'}
 ]},
 'Tau-29':{chart:()=>true,fields:[
  {field:'Outer oxygen ice',host:'Outer oxygen ice',zone:'zone_bw09_oxygen_ice_asteroid_field',pos:[-242,0,-29597],axes:[15000,5000,12000],good:'Oxygen',yield:[1,1],difficulty:2,mobile:[10,150,15,3],rock:'ice'},
  {field:'Oxygen pocket 3',host:'Oxygen pocket 3',zone:'zone_bw09_oxygen_pocket1',pos:[8476,0,-25708],radius:3000,good:'Oxygen',yield:[1,1],difficulty:2,mobile:[6,150,8,3],rock:'ice'},
  {field:'Oxygen pocket 2',host:'Oxygen pocket 2',zone:'zone_bw09_oxygen_pocket2',pos:[126,0,-23058],radius:3000,good:'Oxygen',yield:[1,1],difficulty:2,mobile:[6,150,8,3],rock:'ice'},
  {field:'Oxygen pocket 1',host:'Oxygen pocket 1',zone:'zone_bw09_oxygen_pocket3',pos:[-8684,0,-24039],radius:3000,good:'Oxygen',yield:[1,1],difficulty:2,mobile:[6,150,8,3],rock:'ice'},
  {field:'Carbon works field',host:'Carbon works field',zone:'zone_bw09_nago_carbon_asteroid_field',excluded:excavatorMoorOccupied,pos:[26879,0,-136],axes:[15000,7000,25000],good:'Hydrocarbons',yield:[1,1],difficulty:3,mobile:[10,150,15,3],rock:'carbon'},
  {field:'Juniper methane field',host:'Juniper methane field',zone:'zone_bw09_shinkaku_ice_asteroid_field',excluded:excavatorMoorOccupied,pos:[-31104,0,-7591],axes:[12000,3000,12000],good:'Water',yield:[1,1],difficulty:4,mobile:[10,150,15,3],rock:'ice'},
  {field:'Freeport crystal field',host:'Freeport crystal field',zone:'zone_bw09_freeport6_ice_crystal_field',pos:[-4666,0,24134],axes:[17000,8000,13000],angle:-30,good:'Water',yield:[1,1],difficulty:2,mobile:[10,150,15,3],rock:'ice'}
 ]},
 'Tau-31':{chart:()=>true,fields:[
  {field:'Cedar ice shelf',excluded:excavatorMoorOccupied,host:'Cedar ice shelf',zone:'zone_bw10_ice_crystals',pos:[174,0,-118],radius:100000,good:'Water',yield:[1,1],difficulty:2,mobile:[10,150,15,3],rock:'ice'}
 ]},
 'Tau-37':{chart:()=>chartedOuterWrecks(),fields:[
  {field:'Ferrybank',host:'Ferrybank',zone:'zone_ew01_malvinas_asteroids',pos:[-1789,0,17393],axes:[18000,8000,8000],good:'Niobium',yield:[1,1],difficulty:2,mobile:[10,150,10,2],rock:'ore'},
  {field:'Glasswake',host:'Glasswake',zone:'zone_ew01_bermejo_ice_crystals',pos:[713,0,-18863],axes:[18000,8000,8000],good:'Water',yield:[4,10],difficulty:10,mobile:[10,150,15,3],rock:'ice'},
  {field:'Tinsel Narrows',zone:'zone_ew01_torres_ice_crystal_field',pos:[15379,0,-413],axes:[4000,2000,8000],good:'Water',yield:[1,1],difficulty:5,mobile:[20,200,15,3],rock:'ice',cells:[500,2400,.7]}
 ]},
 'Omicron Beta':{chart:()=>false,fields:[{field:'Gloaming Shelf',zone:'zone_ew02_edge_nebula',by:'src/frontier-surveys.js'}]},
 'Omicron Theta':{chart:()=>chartedOuterWrecks(),fields:[
  {field:'Mallow Fen',zone:'zone_ew04_orinoco_asteroids',pos:[3316,0,-19980],axes:[8000,8000,8000],angle:-45,good:'Alien Organisms',yield:[1,1],difficulty:10,mobile:[10,150,10,2],rock:'organic',cells:[400,1400,.2]},
  {field:'Sedge Sound',host:'Sedge Sound',zone:'zone_ew04_amarus_asteroids',pos:[23914,0,-3152],axes:[8000,8000,18000],angle:5,good:'Alien Organisms',yield:[1,1],difficulty:10,mobile:[10,150,10,2],rock:'organic'},
  {field:'Reedmarsh',host:'Reedmarsh',zone:'zone_ew04_napo_asteroids',pos:[8237,0,19985],axes:[8000,8000,8000],angle:30,good:'Artifacts',yield:[1,1],difficulty:20,mobile:[20,150,10,2],rock:'organic'}
 ]},
 'Omicron Alpha':{chart:()=>!!p.dawnBurialChart,fields:[
  {field:'Alborada debris',host:'Alborada debris',duringStory:true,excluded:(pos,r)=>dist(pos,alboradaSite)<545+r,zone:'zone_hi01_hispania_debris_field',pos:[-7259,0,25722],axes:[1500,1000,3000],angle:70,good:'Scrap Metal',yield:[1,1],difficulty:4,mobile:[10,150,5,2],rock:'scrap'}
 ]},
 'Omicron Gamma':{chart:()=>!!p.crownBurialChart,fields:[
  {field:'Trial Cloud',host:'Trial Cloud',zone:'zone_hi02_malvada_asteroids',pos:[18178,0,-34037],axes:[22000,22000,45000],angle:60,good:'Artifacts',yield:[1,1],difficulty:4,mobile:[20,150,10,2],rock:'organic',cells:[400,1400,.2]},
  // The enlarged Crete covers the surveyed fix, so the yard's debris follows the yard.
  {field:'Quay Sweepings',zone:'zone_hi02_tenereife_debris_field',anchor:['Tripoli Shipyard',[-4419,0,20210]],pos:[-4690,0,20036],radius:3000,good:'Scrap Metal',yield:[3,7],difficulty:2,mobile:[10,150,5,2],rock:'scrap',cells:[400,1500,.6]}
 ]},
 'Magellan':{chart:()=>true,fields:[
  {field:'Eastwatch ice field',host:'Eastwatch ice field',zone:'zone_iw03_weddell_ice_field',pos:[58768,0,-4105],axes:[45000,10000,70000],good:'Water',yield:[1,1],difficulty:4,mobile:[10,150,15,3],rock:'ice'},
  {field:'Lantern ice field',excluded:lanternHoistChannel,host:'Lantern ice field',zone:'zone_iw03_barrier_ice_asteroids',pos:[-48554,0,-5636],axes:[42000,27000,77000],good:'Water',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ice'}
 ]},
 // Solstice keeps its generated port fixes. Its three fields are carried by one
 // translation that puts the surveyed ice mine on Montezuma Base.
 'Cortez':{chart:()=>true,anchor:['Montezuma Base',[2918,0,23758]],fields:[
  {field:'Saltglass Bar',zone:'zone_iw04_corcovado_field',pos:[-381,0,29115],axes:[15000,5000,20000],angle:-90,good:'Water',yield:[1,1],difficulty:10,mobile:[15,150,15,3],rock:'ice',cells:[400,1200,.4]},
  {field:'Longnight Bank',zone:'zone_iw04_roatan_ice_crystals',pos:[-34691,0,-1910],axes:[18000,13000,28000],good:'Water',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ice',cells:[400,1600,.2]},
  {field:'Dovecote Bank',zone:'zone_iw04_paloma_ice_crystals',pos:[34847,0,-1910],axes:[18000,13000,28000],good:'Water',yield:[1,1],difficulty:10,mobile:[20,150,15,3],rock:'ice',cells:[400,1600,.5]}
 ]},
 // Three house systems already fly their surveyed charts, so their fields use the same table.
 'Cambridge':{chart:()=>!!p.scholarsReachSurvey,fields:[
  {field:'Proctor seam',zone:'zone_br03_cardiff_mine',pos:[32463,0,-62723],radius:6000,good:'Beryllium',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ore',cells:[400,1400,.4]},
  {field:'Rift border ice',host:'Rift border ice',zone:'zone_br03_keswick_ice_asteroids',pos:[72659,0,-15648],axes:[23000,13000,38000],good:'Water',yield:[1,1],difficulty:10,mobile:[15,100,10,2],rock:'ice'},
  {field:'South campus ice',host:'South campus ice',zone:'zone_br03_grasmere_ice_asteroids',pos:[36860,0,46980],axes:[23000,13000,28000],angle:-40,good:'Water',yield:[1,1],difficulty:10,mobile:[10,150,15,3],rock:'ice'}
 ]},
 'Leeds':{chart:()=>!!p.greyhavenSurvey,fields:[
  {field:'Lampblack Bank',zone:'greyhaven_lampblack',enabled:()=>chartedGreyhavenSky(),pos:[-30350,0,-49060],axes:[9200,3200,5800],angle:-22,good:'Hydrocarbons',yield:[1,2],difficulty:6,mobile:[15,150,12,3],rock:'carbon',cells:[400,1400,.45]},
  {field:'Washhouse Shelf',zone:'greyhaven_washhouse',enabled:()=>chartedGreyhavenSky(),pos:[-35400,0,42200],axes:[11400,3800,6500],angle:34,good:'Water',yield:[1,2],difficulty:5,mobile:[14,150,14,3],rock:'ice',cells:[400,1500,.5]},
  {field:'Greywether Drift',excluded:excavatorMoorOccupied,zone:'zone_br04_stokes_mineable_asteroid_field',pos:[65098,0,-16919],axes:[10000,4000,10000],good:'Niobium',yield:[1,1],difficulty:10,mobile:[30,150,15,3],rock:'ore',cells:[400,1600,.5]}
 ]},
 'Manchester':{chart:()=>chartedIronmereCarbon(),fields:[{field:'Pale Harbor carbon ice',zone:'zone_br02_birmingham_ice_asteroid_field',
  by:'src/ironmere-carbon.js',pos:[-25432,0,-61275],axes:[25000,15000,25000],good:'Hydrocarbons',yield:[1,1],difficulty:2,mobile:[14,150,15,3]},...['north','south'].map((part,i)=>({field:'Verdant Harbor '+part+' ice',zone:'zone_br02_sheffield_'+part+'_ice_asteroid_field',
  by:'src/ironmere-water.js',pos:i?[46079,0,23375]:[45457,0,-44128],axes:i?[30000,15000,30000]:[25000,15000,45000],angle:i?0:70,
  good:'Water',yield:[1,1],difficulty:10,mobile:[9,150,15,3]}))]},
 'New Berlin':{chart:()=>chartedEisenmark(),fields:[
  {field:'Breaker Shoal',zone:'zone_rh01_ruhr_debris_field',pos:[-55329,0,-25040],radius:12000,good:'Scrap Metal',yield:[1,1],difficulty:2,mobile:[10,150,10,5],rock:'scrap',cells:[400,1500,.4]}
 ]}
};
// Static rock of each kind: its HUD class, the cube stencil (corner, diameter)
// and the names of a loaded and a barren mobile rock.
const miningRock={
 ice:{kind:'ice field',noun:'ice',look:{ice:true},stencil:[[1,40],[2,80],[3,40],[5,80]],rich:'Clear ice shard',barren:'Drifting rime'},
 carbon:{kind:'carbon field',noun:'carbon ice',look:{ice:true},stencil:[[0,40],[1,60],[3,80],[4,40],[5,60]],rich:'Tar-veined shard',barren:'Drifting soot ice'},
 ore:{kind:'asteroid field',noun:'fragment',look:{},stencil:[[0,10],[1,60],[2,60],[3,30],[4,60],[5,60]],rich:'Ore nodule',barren:'Drifting gangue'},
 organic:{kind:'growth field',noun:'growth',look:{organicStone:true},stencil:[[0,90],[1,60],[2,200],[3,30],[4,60],[6,10]],rich:'Ripe nodule',barren:'Drifting husk'},
 scrap:{kind:'debris field',noun:'wreckage',look:{colonyPlate:true},stencil:[[0,14],[4,40],[5,86]],rich:'Sound hull plate',barren:'Drifting slag'}
};
let liveMining=[],miningCorridors=[];
function miningCensus(){
 return Object.fromEntries(Object.entries(frontierMining).map(([system,set])=>[system,set.fields.map(f=>({retail:f.zone,name:f.field,by:f.by,
  pos:f.pos,size:f.axes||f.radius,angle:f.angle||0,good:f.good,staticCount:f.by?null:[0,0],count:f.yield,difficulty:f.difficulty,
  mobile:f.mobile&&f.mobile[0]+' within '+f.mobile[1]+' m at '+f.mobile[2]+' m/s',anchor:f.anchor||set.anchor||null}))]));
}
function insideMining(f,pos){
 const x=pos[0]-f.pos[0],y=pos[1]-f.pos[1],z=pos[2]-f.pos[2];
 if(!f.axes)return Math.hypot(x,y,z)<f.radius;
 return Math.hypot((f.cos*x+f.sin*z)/f.axes[0],y/f.axes[1],(-f.sin*x+f.cos*z)/f.axes[2])<1;
}
function miningShift(anchor){
 if(!anchor)return [0,0,0];
 const port=laneRoutePort(anchor[0]);
 return port?V.sub(port.pos,anchor[1]):[0,0,0];
}
// Runs after the system's own zones exist, so a hosted field can find its host.
function placeFrontierMining(){
 liveMining=[];miningCorridors=[];
 delete flight.miningDrift;delete flight.miningCellKey;flight.miningCells=new Set();
 const set=frontierMining[p.system]||(chartedOuterWrecks()&&nativeWreckCharts[p.system]?.rockFields);
 if(!set||!set.chart())return;
 for(const f of set.fields){
  if(f.by||f.enabled&&!f.enabled()||p.mission?.source==='story'&&!f.duringStory)continue;
  const pos=V.add(f.pos,miningShift(f.anchor||set.anchor)),angle=(f.angle||0)*Math.PI/180,r=f.radius||Math.max(...f.axes);
  if(f.host&&!hazardZones.some(z=>z.name===f.host&&dist(z.pos,pos)<1))continue;
  const site={...f,pos,r,cos:Math.cos(angle),sin:Math.sin(angle),volume:f.radius?f.radius**3:f.axes[0]*f.axes[1]*f.axes[2]};
  liveMining.push(site);
  if(!f.host)hazardZones.push({name:f.field,kind:miningRock[f.rock].kind,pos,r,axes:f.axes,cos:site.cos,sin:site.sin,miningField:site});
 }
 // Where surveyed volumes overlap, the smallest one governs the pilot's rocks.
 liveMining.sort((a,b)=>a.volume-b.volume);
 if(liveMining.some(f=>f.cells)){
  const routes=new Map();
  for(const e of world)if(e.kind==='lane'){const key=e.laneRoute??e.id+'/'+e.mate;if(!routes.has(key))routes.set(key,[]);routes.get(key).push(e)}
  for(const rings of routes.values()){
   rings.sort((a,b)=>(a.gridIndex??0)-(b.gridIndex??0));
   for(let i=1;i<rings.length;i++)miningCorridors.push([rings[i-1].pos,rings[i].pos]);
  }
  for(const e of world)if(e.kind==='lane'&&e.mate!=null&&e.laneRoute==null){const mate=getE(e.mate);if(mate)miningCorridors.push([e.pos,mate.pos])}
 }
}
function miningClear(pos,r,solids){
 return !miningCorridors.some(([a,b])=>segmentGap(a,b,pos)<300+r)&&
  !solids.some(e=>dist(e.pos,pos)<e.r+r+(['station','gate','hole','lane'].includes(e.kind)?600:65));
}
function updateMiningCells(){
 const fields=liveMining.filter(f=>f.cells);
 if(!fields.length)return;
 const key=fields.map(f=>flight.pos.map(n=>Math.floor(n/f.cells[0])).join('/')).join(' ');
 if(flight.miningCellKey===key)return;
 flight.miningCellKey=key;
 const active=new Set(),previous=flight.miningCells||new Set();
 let solids=null;
 for(const f of fields){
  const [size,fill,empty]=f.cells,reach=f.yield?Math.min(fill,1600):fill,kind=miningRock[f.rock];
  if(dist(flight.pos,f.pos)>f.r+reach)continue;
  // Singularize the contact only. Field names also seed the cell layout.
  const contact=f.field.endsWith(' '+kind.noun+'s')?f.field.slice(0,-1):f.field+' '+kind.noun;
  solids??=world.filter(e=>!e.dead&&(['planet','station','gate','hole','wreck','lane'].includes(e.kind)||e.yardBattery||e.shelfBattery));
  const origin=flight.pos.map(n=>Math.floor(n/size)),depth=Math.ceil(reach/size);
  for(let dx=-depth;dx<=depth;dx++)for(let dy=-depth;dy<=depth;dy++)for(let dz=-depth;dz<=depth;dz++){
   const cell=[origin[0]+dx,origin[1]+dy,origin[2]+dz],center=cell.map(n=>(n+.5)*size);
   if(dist(center,flight.pos)>reach||!insideMining(f,center))continue;
   const id=f.field+'/'+cell.join('/');active.add(id);
   if(previous.has(id))continue;
   const rand=seeded(id);if(rand()<empty)continue;
   const turn=Math.floor(rand()*4)*Math.PI/2,cos=Math.cos(turn),sin=Math.sin(turn);
   for(const [index,diameter] of f.stencil||kind.stencil){
    const [x,y,z]=outerRockOffsets[index],pos=V.add(center,[(cos*x-sin*z)*size/2,y*size/2,(sin*x+cos*z)*size/2]);
    const r=diameter/2,model=Math.floor(rand()*(f.rock==='ore'?24:12)),yaw=rand()*6.28,pitch=rand()*6.28,roll=rand()*6.28;
    if(f.excluded?.(pos,r)||!miningClear(pos,r,solids))continue;
    add('rock',contact,pos,{miningCell:id,fieldRock:true,r,scale:r,model,yaw,shelfPitch:pitch,roll,spin:0,ore:0,good:f.good,...kind.look});
   }
  }
 }
 if(previous.size)world=world.filter(e=>!e.miningCell||active.has(e.miningCell));
 flight.miningCells=active;
}
// Only the current drift bubble is live. Keep empty slots too, so a
// shattered nodule cannot reappear beside its own cargo on Continue.
function savedMiningDrift(){
 const group=flight.miningDrift;
 if(!group?.site?.mobile||p.port||p.mission||transit||warp||chartedTexasFields()||!insideMining(group.site,flight.pos))return {};
 const pieces=group.pieces.map(({pos,vel,spin,roll,yaw,size,cycle,entity,birth})=>{
  const piece={pos,vel,spin,roll,yaw,size,cycle};
  if(entity&&!entity.dead){
   piece.birth=birth;
   if(entity.hp!=null)piece.hp=entity.hp;
   if(entity.id===focusId)piece.selected=true;
  }
  return piece;
 });
 return {miningDrift:{system:p.system,field:group.site.field,pieces}};
}
function restoreMiningDrift(saved){
 if(!saved||p.mission||p.port||saved.system!==p.system||chartedTexasFields())return;
 const site=liveMining.find(f=>insideMining(f,flight.pos));
 if(!site?.mobile||site.field!==saved.field||!Array.isArray(saved.pieces)||saved.pieces.length!==site.mobile[0])return;
 const [,,speed,spinMax]=site.mobile;
 const vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 const pieces=[];
 for(const row of saved.pieces){
  if(!row||!vector(row.pos)||!vector(row.vel)||dist(row.pos,flight.pos)>tractorReach+speed||
     V.len(row.vel)>speed+.001||![row.spin,row.roll,row.yaw,row.size].every(Number.isFinite)||
     Math.abs(row.spin)>spinMax||row.size<.45||row.size>1.95||!Number.isSafeInteger(row.cycle)||row.cycle<1)return;
  const {pos,vel,spin,roll,yaw,size,cycle}=row;
  pieces.push({pos,vel,spin,roll,yaw,size,cycle});
 }
 flight.miningDrift={site,pieces};
 for(const [i,row] of saved.pieces.entries()){
  if(!vector(row.birth)||!insideMining(site,row.birth)||site.excluded?.(row.pos,row.size))continue;
  const rock=addMiningDrifter(site,pieces[i],i,row.birth);
  if(row.hp>0&&row.hp<=26&&Number.isFinite(row.hp))rock.hp=row.hp;
  if(row.selected)focusId=rock.id;
 }
}
function addMiningDrifter(site,piece,i,birth){
 const kind=miningRock[site.rock],rand=seeded(site.field+'/'+birth.join('/'));
 const rich=site.yield&&rand()<1/site.difficulty;
 const ore=rich?site.yield[0]+Math.floor(rand()*(site.yield[1]-site.yield[0]+1)):0;
 piece.birth=birth;
 // Derive the same yield and surface from the original position. The
 // moving centre can be several ship lengths away by the next save.
 const rock=piece.entity=add('rock',ore?kind.rich:kind.barren,birth,{miningDrifter:site.field,fieldRock:true,model:(i+3*piece.cycle)%(site.rock==='ore'?24:12),
  r:piece.size,scale:piece.size,vel:piece.vel,yaw:piece.yaw,shelfPitch:piece.roll,roll:0,ore,good:site.good,...kind.look});
 rock.pos=piece.pos;
 return rock;
}
// A loaded mobile rock is one in `difficulty`; its yield is drawn evenly from
// the surveyed range. Barren rocks and all static rock release nothing.
function updateFrontierMining(dt){
 if(!liveMining.length)return;
 if(chartedTexasFields()){updateTexasDebris(dt);return}
 const site=liveMining.find(f=>insideMining(f,flight.pos)),prior=flight.miningDrift;
 if(prior&&prior.site!==site){for(const piece of prior.pieces)if(piece.entity)piece.entity.dead=true;delete flight.miningDrift}
 if(site){
  const group=flight.miningDrift??={site,pieces:[]},old=group.pieces;
  // Keep a selected rock in its own slot while the pilot turns and
  // fires. Recycling it at the scenery radius erases shots in flight.
  const lock=target(),retained=lock?.miningDrifter===site.field?
   {piece:old.find(q=>q.entity===lock),reach:tractorReach}:null;
  const pieces=driftingFragments(old.slice(),dt,site.field,...site.mobile,retained);
  for(const [i,piece] of pieces.entries()){
   if(piece===old[i]){
    if(piece.entity&&!piece.entity.dead){
     if(site.excluded?.(piece.pos,piece.size))piece.entity.dead=true;
     else{piece.entity.pos=piece.pos;piece.entity.shelfPitch=piece.roll}
    }
    continue;
   }
   if(old[i]?.entity)old[i].entity.dead=true;
   if(!insideMining(site,piece.pos)||site.excluded?.(piece.pos,piece.size)||world.some(e=>!e.dead&&(
    worksCarrier(e)||e.tern||e.longhand||e.riftLine||e.saffronPatrol?.startsWith('rift/')?berylChipConflict(e,piece.pos,piece.size):
    ['wreck','station','gate','hole','rock','planet','lane'].includes(e.kind)&&dist(e.pos,piece.pos)<e.r+piece.size+2)))continue;
   addMiningDrifter(site,piece,i,piece.pos);
  }
  group.pieces=pieces;
 }
 updateMiningCells();
}
