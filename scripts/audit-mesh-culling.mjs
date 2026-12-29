#!/usr/bin/env node
// Ray screen for the Canvas 2D renderer's back-face cull.
//
// drawCanvasMesh uses the authored visible side of each flat plate. On a
// smooth surface it uses the geometric plane oriented toward the three shading
// normals. Mode 15 draws both sides. This audit uses the actual helper from
// the checkout being screened and falls back to the first-vertex rule for
// older revisions. WebGL draws both sides.
//
// For every mesh this script looks from 26 outside viewpoints (the directions
// of a 3x3x3 grid without its centre), casts a square grid of parallel rays at
// the mesh and finds the first triangle each ray meets. A ray is "culled" when
// every triangle at that first surface would be dropped by the rule above for
// an eye far away along the viewing direction. Coincident plates wound both
// ways count as visible.
//
// Each culled ray is put in one of two columns. "Plate wound away": the plate's
// own winding faces away from the viewer, so it is either wound into the solid
// it bounds or it is the back of an open, single-sided sheet. "Normal only":
// the plate faces the viewer and only its stored (smoothed) normal turns away,
// as on older revisions near the silhouette of a rounded mesh.
//
// The shipped scripts are loaded the way tests/helpers/legacy-game.mjs loads them (vm,
// DOM stubbed), and the real builders are called with the arguments their real
// call sites use.
//
//   node scripts/audit-mesh-culling.mjs               table, exit 1 above threshold
//   node scripts/audit-mesh-culling.mjs --json        machine-readable
//   node scripts/audit-mesh-culling.mjs --only hangar  meshes whose name contains the text
//   node scripts/audit-mesh-culling.mjs --detail --only "Landmarks.bellOreSkip()"
//                                                     the culled plates behind each count
//   --grid 32          rays per side of each view (default 32)
//   --threshold 0.005  share of first-hit rays above which an unreviewed mesh fails
//   --all              list meshes with no culled ray as well
//   --root <dir>       screen the game in another checkout (an older commit)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const flag=name=>args.includes('--'+name);
const option=(name,fallback)=>{const at=args.indexOf('--'+name);return at<0?fallback:args[at+1]};
// --root screens another checkout of the game (an older commit, say) with this script.
const root=path.resolve(option('root',here));
const grid=Number(option('grid',32)),threshold=Number(option('threshold',.005)),only=option('only',null),wanted=(only||'').toLowerCase();

function loadGame(){
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const nodes=new Map(),noop=()=>{},pen=new Proxy({},{get:()=>noop,set:()=>true});
 function node(){return {style:{setProperty:noop},classList:{add:noop,remove:noop,contains:()=>false},innerHTML:'',textContent:'',clientWidth:1280,clientHeight:800,width:1280,height:800,isConnected:true,addEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>node(),querySelectorAll:()=>[],getContext:()=>pen,remove:noop};}
 const document={baseURI:'http://localhost/',querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll:()=>[],getElementById:s=>document.querySelector('#'+s),documentElement:node(),body:node(),createElement:()=>node(),addEventListener:noop,hidden:false};
 const quiet={...console,log:noop,info:noop,warn:noop};
 const context=vm.createContext({console:quiet,URL,document,localStorage:{getItem:()=>null,setItem:noop},navigator:{getGamepads:()=>[]},Image:class{complete=false},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1});
 for(const [,file] of html.matchAll(/<script src="([^"]+)"/g)){
  let code=fs.readFileSync(path.join(root,file),'utf8');
  if(file.endsWith('/input.js'))code=code.slice(0,code.indexOf('try{renderer=new SpaceRenderer'));
  new vm.Script(code,{filename:file}).runInContext(context);
 }
 const run=code=>vm.runInContext(code,context);
 run(`AudioDeck={setSystem(){},speak(){},cue(){},stopVoice(){},playConversation(){},stopConversation(){},setVolume(){},setMusic(){},setVoice(){},setVoiceFallback(){},isSpeaking(){return false}};
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};save=()=>{};p=newPilot('free');spawnLocal();enterFlight();`);
 return run;
}

// Builders that take arguments. Each expression is evaluated inside the game
// and returns [[label, mesh], ...] built with the arguments of the real call
// sites (named beside each). A builder absent from this table is called with
// no arguments. Anything that cannot be built is reported, never skipped.
const range=(name,values,extra='')=>`[${values}].map(v=>[${JSON.stringify(name)}+'('+JSON.stringify(v)+${JSON.stringify(extra)}+')',${name}(v${extra})])`;
const upTo=(count,from=0)=>`...Array.from({length:${count}},(unused,i)=>i+${from})`;
const sockets=`[...new Set(U.ships.filter(o=>o.mooring).map(o=>freightSocket({model:o.model}).length).concat(freightSocket({model:Models.names.indexOf('Train'),scale:32}).length))]`;
const catalog={
 // Moving props and assemblies. Screen each independently positioned part.
 'Landmarks.preparedLens':null,
 'Landmarks.preparedMiner':null,
 'Landmarks.schoolGlider':range('Landmarks.schoolGlider','false,true'),
 'Landmarks.nightCylinder':`Object.values(knockCalls).flatMap(({code,reply})=>[false,true].map(seam=>['Landmarks.nightCylinder('+code+reply+','+seam+')',Landmarks.nightCylinder(code+reply,seam)]))`,
 'Landmarks.lampCast':range('Landmarks.lampCast',"'names','hammer'",",'10110'"),
 'Landmarks.quayCheck':range('Landmarks.quayCheck',"{shaft:'East',evi:'06:15',sol:'08:42'}"),
 'Landmarks.rift5Base':`Object.keys(rift5Bases).flatMap(type=>{prepareRift5Docks(type);return ['ice','gun mounts','gallery','door'].map(part=>['Landmarks.rift5Base('+type+','+part+')',Landmarks.rift5Base(type,part)])})`,
 'Landmarks.tidalFoundation':range('Landmarks.tidalFoundation','1',',[0,-.1,-.2,-.1,0,.1,.2,.1]'),
 'Landmarks.tidalGun':`[...tidalGunModels,...soundingGunModels].flatMap((spec,i)=>['stand','barrel'].map(part=>['Landmarks.tidalGun('+(i+1)+','+part+')',Landmarks.tidalGun(i+1,part,spec)]))`,
 'Landmarks.rockEmplacement':range('Landmarks.rockEmplacement','...Object.keys(rockEmplacements)',',0'),
 'Landmarks.refineryWorkshop':range('Landmarks.refineryWorkshop','1',',0,true'),
 'Landmarks.damagedSundial':range('Landmarks.damagedSundial','[]'),
 'Landmarks.refineryPlate':range('Landmarks.refineryPlate','1'),
 'Landmarks.badlandsWashing':range('Landmarks.badlandsWashing','0,1,2'),
 'Landmarks.deckGunWreck':range('Landmarks.deckGunWreck','0,1'),
 'Landmarks.splitPlate':range('Landmarks.splitPlate','0,1,2,3'),
 'Landmarks.choirCapital':`[['Landmarks.choirCapital(film)',sphereFilmBattleship()]]`,
 'Landmarks.woundedHull':`[['Landmarks.woundedHull(sundial)',Landmarks.woundedHull(Landmarks.sundial(),true,[],lit=>lit>=.3)]]`,
 'Landmarks.turnedPart':`(()=>{const m={p:[],n:[],c:[],e:[]};Landmarks.turnedPart(m,[0,0,0],[0,1,0],[[0,0],[0,.014,'#858585'],[.1,.014,'#655749'],[.1,0,'#858585']],8);return [['Landmarks.turnedPart(pin)',m]]})()`,
 'Models.greyfinRemnant':range('Models.greyfinRemnant','false,true'),
 'Models.frostlineWreck':`[35,36].flatMap(model=>[0,1,2].map(group=>['Models.frostlineWreck('+model+','+group+')',Models.frostlineWreck(model,group)]))`,
 'Models.rellLighter':`['head','rack'].flatMap(part=>[false,true].map(compact=>['Models.rellLighter('+part+','+compact+')',Models.rellLighter(part,compact)]))`,
 'Models.rellSection':`[false,true].flatMap(bow=>[false,true].map(compact=>['Models.rellSection('+bow+','+compact+')',Models.rellSection(bow,compact)]))`,
 'Models.strippedFighter':range('Models.strippedFighter','0'),
 'Models.wreckTransport':`['Two-pod Transport','Four-pod Transport'].flatMap(name=>[true,false].map(empty=>['Models.wreckTransport('+name+','+empty+')',Models.wreckTransport(Models.shipIndex(name),['green','green','green','green'],empty)]))`,
 'Items.mountJack':range('Items.mountJack',"'track',1,3,'ram1','lug','short lug'"),
 'Items.launcherGuides':`U.secondaries.map((spec,i)=>['Items.launcherGuides('+i+')',Items.launcherGuides(Items.projectile(spec),1,.25,.2)])`,
 'Landmarks.acousticArray':range('Landmarks.acousticArray',"'body','rotor','flash'"),
 'Landmarks.carbonAnalyser':range('Landmarks.carbonAnalyser',"'scope','note','hertz','bearing','destination','play','sent','peak','head','panel','labels','wheel','needle','arm','core','bulb','desk','book','lab'"),
 'Landmarks.carbonHardware':range('Landmarks.carbonHardware',"'sample','hatch','seal'"),
 'Landmarks.nightShift':range('Landmarks.nightShift',"'freight','public','pencil','binding','thread','return','clips','shaft','patina','steel','desk','lamp','pad','graphite'"),
 'Landmarks.fareHardware':range('Landmarks.fareHardware',"'ship','recorder','hammer'"),
 'Landmarks.auctionReceipt':range('Landmarks.auctionReceipt',"'case','base','lid','slip','photo','fixtures','bench','lamp'"),
 'Landmarks.witnessReader':range('Landmarks.witnessReader',"'signals','sale','counter','casing','controls','sockets','notary','room','lamp'"),
 'Landmarks.claimsDesk':range('Landmarks.claimsDesk',"'bench','crt','list','wheelhouse','console','keys','holder','spare','clipboard','lamp'"),
 'Landmarks.assemblyBeacon':range('Landmarks.assemblyBeacon',"'body','acquired'"),
 'Landmarks.arrivalRegister':range('Landmarks.arrivalRegister',"'paper','binding','thread','desk','fittings'"),
 'Landmarks.condenser':range('Landmarks.condenser',"'module','amber','green','off','rack','plumbing','liquid','meniscus','glass','bubble'"),
 'Landmarks.planetRingPart':range('Landmarks.planetRingPart',"'hoop','bridge','ram','rod','upper','lower'"),
 'Landmarks.coldStore':range('Landmarks.coldStore',"'pod','frame','loaded','bay-0'"),
 'Landmarks.pumpWages':range('Landmarks.pumpWages',"'clip','pad','sheet'"),
 'Landmarks.outerPump':range('Landmarks.outerPump',"'wheel','dog','pivot','needle'"),
 'Landmarks.boothHead':range('Landmarks.boothHead',"'rook','kade'"),
 'Landmarks.lensFragment':range('Landmarks.lensFragment',"'A','B'"),
 'Landmarks.lensQuarter':range('Landmarks.lensQuarter',"'A','B'"),
 'Landmarks.lensFoundations':range('Landmarks.lensFoundations',"'A','B'"),
 'Models.shearPart':range('Models.shearPart',"'upper','lower','red','amber'"),
 'Models.recoverySection':range('Models.recoverySection',"'root','bow','stern'"),
 'Landmarks.tobinTin':range('Landmarks.tobinTin',"'box','nameplate','receipt','lid','latch','tray'"),
 // src/gloaming-station.js: furnaceWatch:i+1 for three posts. Returns {skin,works,seat}.
 'Landmarks.furnaceWatch':`[1,2,3].flatMap(v=>[['Landmarks.furnaceWatch('+v+').skin',Landmarks.furnaceWatch(v).skin],['Landmarks.furnaceWatch('+v+').works',Landmarks.furnaceWatch(v).works]])`,
 // src/pale-reach-defense.js reads turret seats from this builder: it returns
 // points, not a mesh. The mesh those seats stand on is gloamingShell.
 'Landmarks.gloamingSeats':null,
 // src/ship-equipment.js visitFreightPanels: hash(...)%32.
 'Landmarks.manifestPanel':range('Landmarks.manifestPanel',upTo(32)),
 // src/walker-terminals.js: one cart and one harbour for each terminal specification.
 'Landmarks.harborCart':range('Landmarks.harborCart',upTo(4)),
 'Landmarks.saffronHarbor':`saffronHarbors.map(spec=>['Landmarks.saffronHarbor('+spec.name+')',Landmarks.saffronHarbor(spec)])`,
 // src/ship-equipment.js and src/walker-mining.js: freightSocket(craft).length
 // for every hull that carries a mooring, and for the 32 m company train.
 'Landmarks.freightCoupler':`${sockets}.map(v=>['Landmarks.freightCoupler('+v.toFixed(3)+')',Landmarks.freightCoupler(v)])`,
 'Landmarks.freightJaw':`${sockets}.map(v=>['Landmarks.freightJaw('+v.toFixed(3)+')',Landmarks.freightJaw(v)])`,
 // src/walker-mining.js: e.walkerRig, 0-9 in the field and 104 for the Furnace miner (src/furnace-wrecks.js).
 'Landmarks.walkerMiner':range('Landmarks.walkerMiner',upTo(10)+',104'),
 'Landmarks.miningLink':range('Landmarks.miningLink','minerShoulder,minerForearm'),
 'Landmarks.gloamingShell':range('Landmarks.gloamingShell','false,true'),
 'Landmarks.gloamingWorks':range('Landmarks.gloamingWorks','false,true'),
 // src/silt-sound.js: model:(i+7*cycle)%24.
 'Landmarks.siltShale':range('Landmarks.siltShale',upTo(24)),
 // src/alborada.js: thirty drifting plates.
 'Landmarks.alboradaScrap':range('Landmarks.alboradaScrap',upTo(30)),
 // src/frontier-surveys.js: model i+10 at the outcrops and (i+3*cycle)%24 adrift.
 'Landmarks.mantleFragment':range('Landmarks.mantleFragment',upTo(34)),
 'Landmarks.cityPowerSupply':`innerCrystals.map((q,i)=>['Landmarks.cityPowerSupply('+i+')',Landmarks.cityPowerSupply(i)])`,
 'Landmarks.outerBattery':range('Landmarks.outerBattery','false,true'),
 'Landmarks.outerSphereGenerator':`outerFeeds.map((q,i)=>['Landmarks.outerSphereGenerator('+i+')',Landmarks.outerSphereGenerator(i)])`,
 // src/frostline-prison.js: model Math.floor(rand()*12), near and far detail.
 'Landmarks.prisonIce':`Array.from({length:12},(unused,v)=>v).flatMap(v=>[true,false].map(d=>['Landmarks.prisonIce('+v+','+d+')',Landmarks.prisonIce(v,d)]))`,
 // src/forge-vale.js fitForgeCouplings: an outer cylinder of 0.60 reach and a
 // head of 0.55 reach, r=hypot(length/2,3.3). The reach comes from a hull
 // contact inside mission thirteen; 60, 100 and 140 span its limits (10 to 160).
 'Landmarks.slipCoupling':`[60,100,140].flatMap(reach=>[true,false].map(outer=>{const length=reach*(outer?.60:.55),r=Math.hypot(length*.5,3.3);return ['Landmarks.slipCoupling('+length.toFixed(1)+','+outer+','+r.toFixed(2)+')',Landmarks.slipCoupling(length,outer,r)]}))`,
 // src/directorate-extraction.js: e.size and e.r of the three slip frames in the world.
 'Landmarks.slipFrame':`[[[12,18,205],105],[[12,62,12],39],[[9,12,154],79]].map(([size,r])=>['Landmarks.slipFrame('+JSON.stringify(size)+','+r+')',Landmarks.slipFrame(size,r)])`,
 // src/port-vista.js drawHangarInterior: the sockets and clearance of every hull a pilot can park.
 'Landmarks.parkedUndercarriage':`[...new Set(U.ships.map(o=>o.model))].map(model=>{const hull=shipMesh(model),sockets=parkedGearSockets(hull),lo=contactTree(hull).lo,clearance=Math.max(1.45,.58-lo[1]);return ['Landmarks.parkedUndercarriage(model '+model+')',Landmarks.parkedUndercarriage(sockets,clearance)]})`,
 // src/forge-sortie.js forgeYardWatch; the name seeds the plating.
 'Landmarks.veilFlagship':`forgeYardWatch.filter(w=>w[0]==='flag').map(w=>['Landmarks.veilFlagship('+w[1]+')',Landmarks.veilFlagship(w[1])])`,
 // src/veil-system.js veilPartMesh.
 'Landmarks.veilFragment':range('Landmarks.veilFragment',`'cruiser bow','cruiser spine','cruiser stern','flag bow','flag stern'`),
 'Landmarks.veilYardModule':range('Landmarks.veilYardModule',`'lab','works','office ruin','habitat ruin','single rack','single rack ruin','tank rack','tank rack ruin','tank bank','tank bank ruin'`),
 'Landmarks.spireLink':range('Landmarks.spireLink',upTo(4)),
 'Landmarks.frostlineMine':range('Landmarks.frostlineMine','false,true'),
 'Landmarks.goldenCanyon':range('Landmarks.goldenCanyon','false,true'),
 'Landmarks.freightProjector':range('Landmarks.freightProjector','false,true'),
 // src/board-disposal.js disposalMesh: variant 2 is the dispatch drum.
 'Landmarks.disposalCrate':range('Landmarks.disposalCrate','0,1,3'),
 'Landmarks.brokenDepot':range('Landmarks.brokenDepot','-1,1'),
 // src/critical-freight.js criticalFreightId: 1-31 to destroy, 32-61 to recover.
 'Landmarks.criticalCase':range('Landmarks.criticalCase',upTo(61,1)),
 'Landmarks.recoveryCase':range('Landmarks.recoveryCase','0,1,2'),
 'Landmarks.choirLair':range('Landmarks.choirLair','false,true'),
 'Landmarks.lairEmitter':range('Landmarks.lairEmitter','false,true'),
 // src/field-survey.js.
 'Landmarks.fieldReceiver':range('Landmarks.fieldReceiver',`'weather','listener','clock'`),
 'Landmarks.constructionCoil':range('Landmarks.constructionCoil',`'gantry','spine','wired'`),
 'Landmarks.surveyCollar':range('Landmarks.surveyCollar',upTo(4)),
 // src/quill-expedition.js addWickGallery and src/wayfarer.js: whole, then each piece.
 'Landmarks.wickSurvey':range('Landmarks.wickSurvey','null,0,1,2'),
 'Landmarks.collectionStation':range('Landmarks.collectionStation','null,-1,0,1,2'),
 // src/margravine.js draws the whole ship and then its five sections.
 'Landmarks.margravine':range('Landmarks.margravine',`'','body','bow','stern','engine','tower'`),
 // src/eisenmark.js and src/forge-sortie.js; the name seeds the plating.
 'Landmarks.directorateGunboat':`['Directorate','Customs gunboat 1','Customs gunboat 2'].concat(forgeYardWatch.filter(w=>w[0]==='gunboat').map(w=>w[1])).map(v=>['Landmarks.directorateGunboat('+v+')',Landmarks.directorateGunboat(v)])`,
 // The rock is never drawn alone: src/flight-view.js draws the laboratory in
 // its mouth at Pale Reach and src/bellwether.js the ore works at Bellwether,
 // each at the rock's own position, scale and basis.
 'Landmarks.researchLab':range('Landmarks.researchLab','false,true')+`.concat([['Landmarks.researchLab(true) with researchLab(false)',__audit.join(Landmarks.researchLab(true),Landmarks.researchLab(false))],['Landmarks.researchLab(true) with bellOreWorks()',__audit.join(Landmarks.researchLab(true),Landmarks.bellOreWorks())]])`,
 'Landmarks.shutterLeaf':range('Landmarks.shutterLeaf','false,true'),
 // src/ashby-custody.js renderDeckCrew.
 'Landmarks.deckUniform':range('Landmarks.deckUniform',`'medic','port watch','guard'`),
 // The finish changes the paint only. Screen the three different loads and both cable ends.
 'Landmarks.apronServiceCart':range('Landmarks.apronServiceCart',"'power','samples','bottles'",',0'),
 'Landmarks.apronCable':range('Landmarks.apronCable','false,true'),
 'Landmarks.boardingStair':`[-1,1].map(side=>['Landmarks.boardingStair(1.5,'+side+')',Landmarks.boardingStair(1.5,side)])`,
 'Landmarks.deckTempleHair':range('Landmarks.deckTempleHair','-1,1'),
 'Landmarks.restingCrewHand':range('Landmarks.restingCrewHand','-1,1'),
 'Landmarks.cartHub':range('Landmarks.cartHub','-1,1'),
 'Landmarks.ledgerWritingHand':range('Landmarks.ledgerWritingHand','-1,1'),
 'Landmarks.lanternRegister':range('Landmarks.lanternRegister',"'home','missing','visitor'"),
 'Landmarks.lanternToolHand':range('Landmarks.lanternToolHand','-1,1'),
 'Landmarks.beckfordStone':range('Landmarks.beckfordStone','0,6,12,18,36,72'),
 'Landmarks.beckfordBulletin':range('Landmarks.beckfordBulletin','false,true'),
 'Landmarks.deckHead':range('Landmarks.deckHead',`'medic','port watch','guard','rook','doctor','kez','patient','orderly','porter','father','daughter','kade','bartender','van-esch','mair','lookout','tobin','senet'`),
 'Landmarks.admissionReader':range('Landmarks.admissionReader',`'waiting','reading','signed'`),
 'Landmarks.hearthCoat':range('Landmarks.hearthCoat',`'rook','doctor','kez','father','daughter','kade','bartender','van-esch','mair','lookout','tobin','senet'`),
 'Landmarks.crewTrousers':`['pelvis','thigh','shin','boot'].flatMap(part=>(part==='pelvis'?[1]:[-1,1]).map(side=>['Landmarks.crewTrousers('+part+','+side+')',Landmarks.crewTrousers(part,side,0)]))`,
 'Landmarks.hearthSleeve':`['sleeve','forearm'].flatMap(part=>['rook','doctor','kez','father','daughter','kade','bartender','van-esch','mair','lookout','tobin','senet'].flatMap(role=>[-1,1].flatMap(side=>{const m=Landmarks.hearthSleeve(part,role,side),id='Landmarks.hearthSleeve('+[part,role,side].join(',')+')';return part==='forearm'&&!['tobin','bartender'].includes(role)?[[id,m],[id+' hand',m.hand]]:[[id,m]]})))`,
 'Landmarks.hearthStretcher':`[['Landmarks.hearthStretcher()',Landmarks.hearthStretcher()],['Landmarks.hearthStretcher().bedding',Landmarks.hearthStretcher().bedding]]`,
 'Landmarks.hearthMotorPool':`['structure','floor','bench'].map(k=>{const room=Landmarks.hearthMotorPool();return ['Landmarks.hearthMotorPool().'+k,k==='structure'?room:room[k]]})`,
 'Landmarks.havenDome':`[0,1,2].flatMap(i=>[false,true].map(broken=>['Landmarks.havenDome('+i+','+broken+')',Landmarks.havenDome(i,broken)]))`,
 'Landmarks.havenBridge':`havenDomes.map((pos,i)=>{const length=V.len(pos)-(i===2?66:161)-[115,123,108][i]*.84;return ['Landmarks.havenBridge('+i+')',Landmarks.havenBridge(length)]})`,
 'Landmarks.havenRemnant':`havenRemains.map(([,kind],i)=>['Landmarks.havenRemnant('+kind+','+(i+1)+')',Landmarks.havenRemnant(kind,i+1)])`,
 'Landmarks.deckLimb':`['sleeve','forearm','thigh','shin','boot'].flatMap(part=>[false,true].flatMap(medic=>(part==='boot'?[1]:[-1,1]).map(side=>['Landmarks.deckLimb('+part+','+medic+','+side+')',Landmarks.deckLimb(part,medic,side)])))`,
 // src/arch-sortie.js.
 'Landmarks.archFoundation':`[['Landmarks.archFoundation(archRockRings,archBoreRadius)',Landmarks.archFoundation(archRockRings,archBoreRadius)]]`,
 // Ship hulls: every model index, and every hull the registry sells.
 'Models.shipIndex':null,
 'Models.transportPart':`['Two-pod Transport','Four-pod Transport'].flatMap(name=>['bow','stern','bridge'].map(part=>['Models.transportPart('+name+', '+part+')',Models.transportPart(Models.shipIndex(name),part)]))`,
 'Models.ship':`[...new Set([...Models.names.keys(),...U.ships.map(o=>o.model)])].map(i=>['Models.ship('+i+' '+(Models.names[i]||U.ships.find(o=>o.model===i)?.name)+')',shipMesh(i)])`,
 'Models.wreckTrain':range('Models.wreckTrain','false,true'),
 'Models.trainPod':range('Models.trainPod','-1,1'),
 // src/flight-view.js draws the stripe on the Ashby hunter's hull.
 'Models.cabinStripe':`[...new Set(U.ships.map(o=>o.model))].slice(0,12).map(i=>['Models.cabinStripe(model '+i+')',Models.cabinStripe(shipMesh(i))])`,
 'Models.station':range('Models.station','0,1,2'),
 // src/mesh-contact.js asteroidTemplate: Models.rock(model+11, ice, tailings,
 // greenstone, geology). Twenty-four seeds of each kind and the seeds named at
 // fixed call sites.
 'Models.rock':`[['',[]],[' ice',[true]],[' tailings',[false,true]],[' greenstone',[false,false,true]],[' lava',[false,false,false,'lava']],[' ore',[false,false,false,'ore']]].flatMap(([label,flags])=>Array.from({length:24},(unused,i)=>['Models.rock('+(i+11)+label+')',Models.rock(i+11,...flags)])).concat([[80,true],[171,false,false,true],[97,false,false,true],[105,false,false,true],[418,false,false,false,'lava'],[489,false,false,false,'lava'],[560,false,false,false,'lava']].map(a=>['Models.rock('+a.join(',')+')',Models.rock(...a)]))`,
 // Equipment: every gun in both poses, every launcher, round, good and piece of hardware.
 'Items.weapon':`U.guns.map((o,i)=>['Items.weapon('+i+' '+o.name+')',Items.weapon(o)])`,
 'Items.mountedWeapon':`U.guns.map((o,i)=>['Items.mountedWeapon('+i+' '+o.name+')',Items.mountedWeapon(o)])`,
 'Items.launcherRack':`U.secondaries.map((o,i)=>['Items.launcherRack('+i+' '+o.name+')',Items.launcherRack(o)]).concat([['Items.launcherRack(torpedo)',Items.launcherRack({kind:'torpedo'})]])`,
 'Items.projectile':`U.secondaries.map((o,i)=>['Items.projectile('+i+' '+o.name+')',Items.projectile(o)]).concat(['missile','torpedo'].map(k=>['Items.projectile('+k+')',missileBody(k)]),[['Items.projectile(Null Letter)',Items.projectile({name:'Null Letter',kind:'emp'})]])`,
 'Items.commodity':`U.goods.map((o,i)=>['Items.commodity('+i+' '+o.name+')',Items.commodity(o)])`,
 'Items.hardware':`Object.keys(Hardware).flatMap(type=>(type==='shield'?[...new Set([...Hardware.shield,...ShieldMarkets.models.values()])]:Hardware[type]).map(o=>['Items.hardware('+type+'/'+o.id+')',Items.hardware(o,type)]))`,
 'Items.flare':`Hardware.countermeasure.map(o=>['Items.flare('+o.id+')',Items.flare(o)])`,
 'Items.mine':`Hardware.mine.map(o=>['Items.mine('+o.id+')',Items.mine(o)]).concat([['Items.mine(passage mine)',Items.mine({speed:5,radius:53,damage:52})]])`,
 // Returns text.
 'Items.description':null,
};
// Exported names that are not mesh builders, with what they return.
const notMeshes={'Landmarks.preparedLens':'worker cache for lensFragment, lensQuarter and lensFoundations','Landmarks.preparedMiner':'worker cache for walkerMiner','Landmarks.gloamingSeats':'turret seat points for gloamingShell','Models.shipIndex':'an index','Items.description':'text'};

const isMesh=m=>!!m&&typeof m==='object'&&m.p&&m.n&&typeof m.p.length==='number'&&m.p.length>=9&&m.n.length===m.p.length;

// Rooms and articulated props return a record of meshes, often nested in
// arrays alongside positions and pose data. Do not descend into vertex buffers.
function components(value,label,seen=new WeakSet()){
 if(!value||typeof value!=='object'||ArrayBuffer.isView(value)||seen.has(value))return [];
 seen.add(value);
 if(isMesh(value))return [[label,value]];
 return Object.entries(value).flatMap(([key,part])=>components(part,label+'.'+key,seen));
}

function collect(run){
 const built=[],failed=[];
 // Meshes the game draws together at one position, scale and basis are also screened as one.
 run('globalThis.__audit={join:(...meshes)=>({p:meshes.flatMap(m=>Array.from(m.p)),n:meshes.flatMap(m=>Array.from(m.n)),c:meshes.flatMap(m=>Array.from(m.c))})}');
 for(const space of ['Landmarks','Models','Items']){
  const keys=JSON.parse(run(`JSON.stringify(Object.keys(${space}).filter(k=>typeof ${space}[k]==='function'))`));
  for(const key of keys){
   const name=space+'.'+key;
   if(catalog[name]===null)continue;
   // An unqualified term can match a variant name (e.g. Sounder) without
   // appearing in its builder name (Models.ship). Only prune qualified terms.
   if(/^(landmarks|models|items)\./.test(wanted)&&!name.toLowerCase().includes(wanted)&&!wanted.startsWith(name.toLowerCase()))continue;
   const source=catalog[name]||`[[${JSON.stringify(name+'()')},${name}()]]`;
   try{
    run(`__audit.rows=(()=>{return ${source}})()`);
    const count=run('__audit.rows.length');
    if(!count)failed.push({name,reason:'the catalogue expression returned no mesh'});
    for(let i=0;i<count;i++){
     const label=run(`__audit.rows[${i}][0]`),mesh=run(`__audit.rows[${i}][1]`);
     const parts=components(mesh,label);
     if(parts.length)for(const [part,model] of parts)built.push({name:part,builder:name,mesh:model});
     else failed.push({name:label,reason:catalog[name]?'the builder did not return a mesh':'called with no arguments it did not return a mesh (needs a catalogue entry)'});
    }
   }catch(error){failed.push({name,reason:(catalog[name]?'':'called with no arguments: ')+String(error.message||error).split('\n')[0]})}
  }
 }
 for(const name of Object.keys(catalog))if(!only&&catalog[name]&&!built.some(row=>row.builder===name)&&!failed.some(row=>row.name===name||row.name.startsWith(name)))failed.push({name,reason:'catalogue entry names a builder that is not exported'});
 return {built,failed};
}

const directions=[];
for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if(x||y||z)directions.push([x,y,z]);

function screen(mesh,detail=false){
 const planes=facingNormals?.(mesh);
 const p=Float64Array.from(mesh.p),n=Float64Array.from(mesh.n),count=p.length/9;
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){const v=p[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
 const c=lo.map((v,k)=>(v+hi[k])/2);let radius=0;
 for(let i=0;i<p.length;i+=3)radius=Math.max(radius,Math.hypot(p[i]-c[0],p[i+1]-c[1],p[i+2]-c[2]));
 radius=radius||1;
 const eps=radius*2e-4,far=radius*1e4,cells=grid*grid;
 const shown=new Float64Array(cells),hidden=new Float64Array(cells),hiddenBy=new Int32Array(cells);
 const views=[],plates=new Map();let rays=0,culled=0,wound=0;
 for(const direction of directions){
  const length=Math.hypot(...direction),d=direction.map(v=>v/length);
  const seed=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
  let u=[seed[1]*d[2]-seed[2]*d[1],seed[2]*d[0]-seed[0]*d[2],seed[0]*d[1]-seed[1]*d[0]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);
  const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  const eye=c.map((value,k)=>value+d[k]*far);
  shown.fill(-Infinity);hidden.fill(-Infinity);hiddenBy.fill(-1);
  const half=grid/2,unit=half/radius;
  for(let t=0;t<count;t++){
   const i=t*9;
   const facing=planes||n,j=planes?t*3:i;
   const drop=facing[j]*(eye[0]-p[i])+facing[j+1]*(eye[1]-p[i+1])+facing[j+2]*(eye[2]-p[i+2])<0;
   let x=p[i]-c[0],y=p[i+1]-c[1],z=p[i+2]-c[2];
   const X0=half+(x*u[0]+y*u[1]+z*u[2])*unit,Y0=half+(x*v[0]+y*v[1]+z*v[2])*unit,Z0=x*d[0]+y*d[1]+z*d[2];
   x=p[i+3]-c[0];y=p[i+4]-c[1];z=p[i+5]-c[2];
   const X1=half+(x*u[0]+y*u[1]+z*u[2])*unit,Y1=half+(x*v[0]+y*v[1]+z*v[2])*unit,Z1=x*d[0]+y*d[1]+z*d[2];
   x=p[i+6]-c[0];y=p[i+7]-c[1];z=p[i+8]-c[2];
   const X2=half+(x*u[0]+y*u[1]+z*u[2])*unit,Y2=half+(x*v[0]+y*v[1]+z*v[2])*unit,Z2=x*d[0]+y*d[1]+z*d[2];
   const x0=Math.max(0,Math.ceil(Math.min(X0,X1,X2)-.5)),x1=Math.min(grid-1,Math.floor(Math.max(X0,X1,X2)-.5));if(x1<x0)continue;
   const y0=Math.max(0,Math.ceil(Math.min(Y0,Y1,Y2)-.5)),y1=Math.min(grid-1,Math.floor(Math.max(Y0,Y1,Y2)-.5));if(y1<y0)continue;
   const area=(X1-X0)*(Y2-Y0)-(X2-X0)*(Y1-Y0);if(Math.abs(area)<1e-12)continue;
   for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){
    const px=gx+.5,py=gy+.5;
    const a=((X1-px)*(Y2-py)-(X2-px)*(Y1-py))/area,b=((X2-px)*(Y0-py)-(X0-px)*(Y2-py))/area,g=1-a-b;
    if(a<0||b<0||g<0)continue;
    const depth=a*Z0+b*Z1+g*Z2,at=gy*grid+gx;
    if(drop){if(depth>hidden[at]){hidden[at]=depth;hiddenBy[at]=t}}else if(depth>shown[at])shown[at]=depth;
   }
  }
  let hit=0,lost=0,away=0;
  for(let at=0;at<cells;at++){
   if(shown[at]===-Infinity&&hidden[at]===-Infinity)continue;
   hit++;
   if(hidden[at]>shown[at]+eps){
    lost++;const i=hiddenBy[at]*9;
    // Does the plate itself face away (its winding), or only its stored normal?
    const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
    if((ay*bz-az*by)*d[0]+(az*bx-ax*bz)*d[1]+(ax*by-ay*bx)*d[2]<0)away++;
    if(detail)plates.set(hiddenBy[at],(plates.get(hiddenBy[at])||0)+1);
   }
  }
  rays+=hit;culled+=lost;wound+=away;views.push({direction,rays:hit,culled:lost});
 }
 const worst=views.filter(view=>view.culled).sort((a,b)=>b.culled/b.rays-a.culled/a.rays).slice(0,3)
  .map(view=>({direction:view.direction,rays:view.rays,culled:view.culled}));
 const result={triangles:count,rays,culled,woundAway:wound,normalOnly:culled-wound,share:rays?culled/rays:0,worst};
 if(detail){
  const round=value=>Math.round(value*1000)/1000;
  result.plates=[...plates].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([t,hits])=>{
   const i=t*9,corner=k=>[p[i+k*3],p[i+k*3+1],p[i+k*3+2]].map(round);
   const face=[(p[i+4]-p[i+1])*(p[i+8]-p[i+2])-(p[i+5]-p[i+2])*(p[i+7]-p[i+1]),(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2]),(p[i+3]-p[i])*(p[i+7]-p[i+1])-(p[i+4]-p[i+1])*(p[i+6]-p[i])];
   const fl=Math.hypot(...face)||1;
   return {triangle:t,hits,corners:[corner(0),corner(1),corner(2)],stored:[n[i],n[i+1],n[i+2]].map(round),winding:face.map(value=>round(value/fl)),
    color:mesh.c?'#'+[0,1,2].map(k=>Math.round(mesh.c[i+k]*255).toString(16).padStart(2,'0')).join(''):null};
  });
 }
 return result;
}

// Meshes read and left as they are, with the reason. A key is a mesh name as
// the table prints it, or a builder (Models.rock) for all of its variants.
// `rays` is the highest culled count the screen may report for one mesh
// before it fails again.
const reviewed=JSON.parse(fs.readFileSync(path.join(here,'scripts/audit-mesh-culling.reviewed.json'),'utf8'));

const run=loadGame(),{built,failed}=collect(run);
// An older checkout uses its original first-vertex cull.
const facingNormals=run('typeof canvasFacingNormals==="function"?canvasFacingNormals:null');
if(flag('list')){for(const row of built.filter(r=>!only||r.name.toLowerCase().includes(wanted)))console.log(row.name,row.mesh.p.length/9);for(const row of failed)console.log('NOT BUILT',row.name,row.reason);process.exit(0)}
const rows=[];
for(const row of built){
 if(only&&!row.name.toLowerCase().includes(wanted))continue;
 const result=screen(row.mesh,flag('detail')),note=reviewed[row.name]||reviewed[row.builder];
 const state=!result.culled?'clean':note&&result.culled<=note.rays?'reviewed':result.share>threshold?'FAIL':'below threshold';
 rows.push({name:row.name,...result,state,reason:note?.reason||null});
}
const failing=rows.filter(row=>row.state==='FAIL'),stale=Object.keys(reviewed).filter(name=>!only&&!built.some(row=>row.name===name||row.builder===name));
const view=d=>'('+d.map(v=>v>0?'+'+v:String(v)).join(',')+')';
if(flag('json'))console.log(JSON.stringify({grid,threshold,viewpoints:directions.length,meshes:rows,notBuilt:failed,notMeshes,staleReviews:stale},null,1));
else{
 const flagged=rows.filter(row=>flag('all')||row.culled).sort((a,b)=>b.share-a.share);
 console.log('| Mesh | Triangles | Rays | Culled | Share | Plate wound away | Normal only | Worst viewpoints (culled/rays) | State |');
 console.log('|-|-|-|-|-|-|-|-|-|');
 for(const row of flagged)console.log(`| ${row.name} | ${row.triangles} | ${row.rays} | ${row.culled} | ${(row.share*100).toFixed(2)}% | ${row.woundAway} | ${row.normalOnly} | ${row.worst.map(w=>view(w.direction)+' '+w.culled+'/'+w.rays).join('; ')||'none'} | ${row.state} |`);
 console.log(`\n${rows.length} meshes screened from ${directions.length} viewpoints with a ${grid}x${grid} ray grid; ${rows.filter(row=>row.culled).length} have a culled first surface, ${failing.length} fail (unreviewed and above ${(threshold*100).toFixed(2)}%).`);
 if(flag('detail'))for(const row of rows.filter(row=>row.culled)){
  console.log('\n'+row.name);
  for(const plate of row.plates)console.log(` triangle ${plate.triangle} hits ${plate.hits} ${plate.color} stored ${plate.stored.join(',')} winding ${plate.winding.join(',')} corners ${plate.corners.map(corner=>corner.join(',')).join(' | ')}`);
 }
 console.log(failed.length?'\nNot built:':'\nEvery exported builder was built.');
 for(const row of failed)console.log(' '+row.name+': '+row.reason);
 console.log('\nExported names that are not mesh builders: '+Object.entries(notMeshes).map(([name,what])=>name+' ('+what+')').join(', '));
 if(stale.length)console.log('\nReviewed entries that no longer name a built mesh: '+stale.join(', '));
}
if(only&&!rows.length)console.error('No mesh matched '+only);
process.exit(failing.length||failed.length||stale.length||!rows.length?1:0);
