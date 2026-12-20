// Read-only. Use the actual classic scripts and fresh in-memory pilots.
// Never load a save, invoke the build or require the private review directory.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {game} from '../game-vm.mjs';
import {scenes,actorId} from './cast-scenes.mjs';

const url=file=>new URL('../../'+file,import.meta.url);
const source=file=>readFileSync(url(file),'utf8');
const art=file=>existsSync(url(file))?file:null;
// Match explicit scene and equipment leads. Keep a one-view painting
// separate from a dedicated study. Neither implies design approval.
const referenceFiles={
 'Waylark':['docs/art-reference/waylark/sheet-01.png','docs/art-reference/waylark/bow-02.png','assets/art/hero-starflier-turn.webp'],
 'Writ Mk I':['docs/art-reference/waylark-weapon/writ-mk-i.png'],
 'hearth-motor-pool':['assets/art/hearth-handover.webp'],
 'hearth-arrival':['assets/art/hearth-apron-aftermath.webp','assets/art/hearth-kez-arrival.webp'],
 'hearth-bar-room':['assets/art/hearth-bar.webp','assets/art/hearth-last-booth.webp'],
 'tobin-workshop':['assets/art/tobin-workshop.webp','assets/art/tobin-repair-mat.webp','assets/art/tobin-panel-docket.webp'],
 'lantern-workshop':['assets/art/lantern-workshop.webp','assets/art/lantern-instruments.webp'],
 'beckford-lab':['assets/art/beckford-lab.webp','assets/art/beckford-warrant-screen.webp'],
 'ashby-custody':['assets/art/slate-receiving-deck.webp'],
 'Silver Harbor Shipyard':['docs/art-reference/silver-harbor-modules.webp'],
 'Golden Hollow':['docs/art-reference/golden-hollow-landing-ring.webp'],
 'Amber Crossing':['docs/art-reference/amber-crossing.webp'],
 'Station':['assets/art/object-station.webp','assets/art/object-shipyard.webp'],
 'Gate':['assets/art/object-gate.webp'],
 'Rock':['assets/art/object-rock0.webp','assets/art/object-rock1.webp']
};
const unique=xs=>[...new Set(xs)];
function group(rows,key){
 const out=new Map();
 for(const row of rows){
  const id=key(row);
  if(!out.has(id))out.set(id,[]);
  out.get(id).push(row);
 }
 return [...out];
}
const counts=xs=>Object.fromEntries(group(xs,x=>x).map(([id,items])=>[id,items.length]));

// Compare full ordered position streams at GPU precision. No welding,
// name heuristics, texture matching or accidental merging by triangle count.
function geometry(m){
 if(!m?.p?.length||m.p.length%9)throw Error('Expected a triangle list');
 const data=new Float32Array(m.p);
 if(!data.every(Number.isFinite))throw Error('Non-finite position');
 return {triangles:data.length/9,shape:createHash('sha256').update(data).digest('hex')};
}

// Run inside scripts/game-vm.mjs. Pass geometry in as a callback to avoid
// retaining a second copy of every mesh and its normals in the output.
function models(geometry){
 const ships=Models.names.map((registry,id)=>{
  const variants=U.ships.flatMap((h,index)=>h.model===id?[{index,name:h.name,role:h.role,
   livery:h.livery,deck:cockpitFit(h).frame}]:[]);
  return {id,registry,name:variants[0]?.name||DisplayNames.text(registry),variants,...geometry(Models.ship(id))};
 });
 const objects=[];
 function add(family,items,build,kind=()=>family){
  items.forEach((item,index)=>{
   const {name,id,registry,tier,turret,npcOnly,workshop}=item;
   objects.push({family,index,name,id,registry,tier,turret,npcOnly,workshop,kind:kind(item),...geometry(build(item))});
  });
 }
 const kind=i=>i.kind;
 add('Gun inspection',U.guns,Items.weapon,kind);
 add('Standard mounted barrel',U.guns,Items.mountedWeapon,kind);
 add('Launcher inspection',U.secondaries,Items.weapon,kind);
 add('Base rack',U.secondaries,Items.launcherRack,kind);
 add('Missile body',U.secondaries,Items.projectile,kind);
 for(const [type,items] of Object.entries(Hardware)){
  add(type,items,spec=>Items.hardware(spec,type),spec=>spec.technology||type);
 }
 add('Mine round',Hardware.mine.filter(i=>i.cartridge),Items.mine);
 add('Flare round',Hardware.countermeasure.filter(i=>i.cartridge),Items.flare);
 // The artefact registry has the same items as the flagged goods.
 U.goods.forEach((good,index)=>{
  const family=good.artifact?'Artifact':'Cargo';
  objects.push({family,index,name:good.name,kind:family,...geometry(Items.commodity(good))});
 });
 const artifacts=U.artifacts.map(a=>a.name);
 const residents=U.systems.flatMap(system=>system.ports.flatMap(port=>{
  const room=residentRoomAt(system.name,port.name);
  return room?.people?[{id:room.id,name:DisplayNames.text(port.name),system:DisplayNames.text(system.name),
   people:room.byId.size,window:room.windowStyle}]:[];
 }));
 const starts=['classic','free'].map(slot=>{
  p=newPilot(slot);
  return {slot,ship:ship().name,guns:weaponMounts().map(m=>U.guns[m.index].name),
   launcher:U.secondaries[p.secondary]?.name,shield:hardwareSpec('shield').name,thruster:hardwareSpec('thruster').name};
 });
 return {ships,objects,artifacts,residents,starts,systems:U.systems.length,landmarks:Object.keys(Landmarks)};
}

// Measure the first body draw, keeping berth geometry separate. This is
// a dispatch trace, not an assertion that each body is visible or dockable.
function systemProbe(index){
 const s=U.systems[index];
 p=newPilot('free');p.system=s.name;p.port=s.planet||s.base||null;spawnLocal();
 const system=DisplayNames.text(s.name),bodies=[],kinds={},routes={};
 for(const e of world){
  kinds[e.kind]=(kinds[e.kind]||0)+1;
  if(['gate','hole','lane','ring'].includes(e.kind)){
   const route=e.kind==='hole'?'hole':surveyedBuiltGate(e)?'built gate':twinLaneRelay(e)?'relay':
    e.choirGate?'Choir gate':e.kind;
   routes[route]=(routes[route]||0)+1;
  }
  if(!['station','planet'].includes(e.kind))continue;
  const draws=[],berths=[],cam={...renderer.cam,eye:V.add(e.pos,[0,0,-Math.max(5,2*e.r)])};
  const r={...renderer,lens:null,cam,mesh:key=>draws.push(key),card(){}};
  // Instrument only this VM. Restore the original after every contact.
  const original=renderBerth;
  renderBerth=(port,ctx,t)=>original(port,{...ctx,mesh:key=>berths.push(key)},t);
  try{drawContact(e,r,cam,0)}finally{renderBerth=original}
  const record=s.ports.find(port=>port.name===e.name);
  const plan=record?portVistaPlan(s,e,record):null;
  const draw=[...new Set(draws)],berth=[...new Set(berths)];
  const name=DisplayNames.text(e.name),id=e.name;
  // The Wager shares the capital hull but adds a racing gallery.
  const family=e.kind==='planet'?e.texture||'terran':e.carrier?'hull '+e.model:draw[0]||'unresolved';
  bodies.push({id,name,kind:e.kind,registryType:record?.type,model:e.model,family,berth,draw,
    frame:plan?.frame,role:plan?.role,structure:plan?.structure,horizon:plan?.horizon});
 }
 const absent=s.ports.filter(q=>!bodies.some(b=>b.id===q.name)).map(({name,type})=>({id:name,type}));
 return {system,registry:s.name,ports:s.ports.length,bodies,absent,kinds,routes};
}

function inventory(){
 if(process.env.GAME_ROOT)throw Error('Unset GAME_ROOT to inspect this checkout and its matching art.');
 const run=game(),{landmarks,...data}=run('('+models.toString()+')')(geometry);
 const probe=run('('+systemProbe.toString()+')');
 const places=Array.from({length:data.systems},(_,i)=>probe(i));
 const stationModels=unique(places.flatMap(s=>s.bodies.filter(e=>/^s\d+$/.test(e.family)).map(e=>e.model)))
  .sort((a,b)=>a-b).map(id=>({id,...geometry(run('Models.station('+id+')'))}));
 for(const h of data.ships){
  const chase=h.registry.toLowerCase().replace(/[^a-z0-9]+/g,'');
  const stem=({35:'cruiser',38:'nomad'})[h.id]||chase;
  h.chase=art('assets/art/chase-'+stem+'.webp');
  h.study=h.id===0?art(referenceFiles.Waylark[0]):null;
 }
 // Static call sites give an index for background and mission-only
 // props that a fresh pilot will not spawn. Count an export only once.
 const scripts=[...source('index.html').matchAll(/<script src="(src\/[^"]+\.js)"/g)].map(m=>m[1]);
 const landmarkUses=Object.fromEntries(landmarks.map(key=>[key,[]]));
 for(const file of scripts){
  const keys=unique([...source(file).matchAll(/\bLandmarks\.([\w$]+)/g)].map(m=>m[1]));
  for(const key of keys)landmarkUses[key]?.push(file);
 }
 const rooms=Object.keys(scenes).map(id=>{
  const file='src/'+id+'.js';
  return {id,file:art(file),people:scenes[id].map(actorId),
   landmarks:landmarks.filter(key=>landmarkUses[key].includes(file))};
 });
 const leads=Object.entries(referenceFiles).map(([name,files])=>({name,files,missing:files.filter(f=>!art(f))}));
 return {...data,places,stationModels,landmarkUses,rooms,leads};
}

function describe(data){
 const {ships,objects,residents,rooms,places,landmarkUses}=data;
 const offers=ships.flatMap(s=>s.variants),shared=ships.filter(s=>s.variants.length>1);
 const hulls=ships.filter(s=>s.variants.length),other=ships.filter(s=>!s.variants.length);
 const bodies=places.flatMap(s=>s.bodies),stations=bodies.filter(b=>b.kind==='station');
 const worlds=bodies.filter(b=>b.kind==='planet'),matched=bodies.filter(b=>b.registryType);
 const guns=objects.filter(o=>o.family==='Gun inspection');
 const collection=key=>Object.entries(places.reduce((totals,s)=>{
  for(const [kind,n] of Object.entries(s[key]))totals[kind]=(totals[kind]||0)+n;
  return totals;
 },{}));
 const labels=values=>values.map(([k,n])=>k+' × '+n).join(', ');
 const shapeCount=list=>unique(list.map(o=>o.shape)).length;
 const table=(heading,rows)=>[heading,heading.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
 const names=list=>list.map(q=>q.name).join(', ');
 const aliases=list=>group(list,o=>o.shape).map(([,q])=>q).sort((a,b)=>b.length-a.length);
 const roles=rooms.flatMap(room=>room.people),calls=Object.values(landmarkUses);
 const lines=[
  '## Registry snapshot',
  'Computed by `node scripts/play/visual-inventory.mjs`. The tables group related work. See the JSON for individual entries and full position hashes.',
  '### Hulls and cockpits',
  table(['Starting pilot','Hull','Guns','Launcher','Shield','Thruster'],data.starts.map(s=>[s.slot,s.ship,s.guns.join(', '),s.launcher,s.shield,s.thruster])),
  offers.length+' named ship entries use '+hulls.length+' model IDs. '+shared.length+' IDs carry multiple names. Another '+other.length+' hull IDs are outside the ship registry. All '+ships.length+' base hulls produce '+shapeCount(ships)+' distinct position streams.',
  table(['Model ID','Ship names using that hull'],shared.map(h=>[h.id,names(h.variants)])),
  'Single-name hulls are '+names(hulls.filter(h=>h.variants.length===1))+'. Additional hull IDs cover '+names(other)+'.',
  'Cockpit frame use across ship entries is '+labels(Object.entries(counts(offers.map(h=>h.deck))))+'.',
  ships.filter(s=>s.chase).length+' IDs have a candidate chase painting by filename. Without a chase match or a linked hull study, check '+names(ships.filter(h=>!h.chase&&!h.study))+'.',
  '### Equipment and cargo',
  table(['Mesh path','Entries','Distinct positions','Largest identical group or first example'],
   group(objects,o=>o.family).map(([family,items])=>{
    const same=aliases(items)[0];
    return [family,items.length,shapeCount(items),names(same.slice(0,3))+(same.length>3?' and '+(same.length-3)+' more':'')];
   })),
  'Use these gun families to plan shared sheets. '+guns.filter(g=>g.turret).length+' gun records are turret flagged and '+guns.filter(g=>g.npcOnly).length+' are marked NPC only.',
  table(['Weapon kind','Entries','Turret flagged','Example'],group(guns,o=>o.kind).map(([kind,list])=>[kind,list.length,list.filter(o=>o.turret).length,list[0].name])),
  'The '+data.artifacts.length+' artifact names also occur in the goods list and are counted once.',
  '### Locations, stations and worlds',
  places.length+' systems list '+places.reduce((n,s)=>n+s.ports,0)+' ports. '+matched.length+' match a spawned body by system and registry name. Entries without a match are '+places.flatMap(s=>s.absent.map(a=>a.id+' ('+s.system+')')).join(', ')+'.',
  'The free-flight sample has '+stations.length+' station contacts. Groups use the first body draw after separating berth draws. Shared capital hulls use the model ID. Attachments can differ within a group.',
  table(['Body key','Contacts','Registered','First named example'],group(stations,b=>b.family)
    .sort((a,b)=>b[1].length-a[1].length).map(([name,list])=>[name,list.length,list.filter(e=>e.registryType).length,(list.find(e=>e.registryType)||list[0]).name])),
  'The '+worlds.length+' globe contacts include stars and moons. Texture families are '+labels(Object.entries(counts(worlds.map(b=>b.family))))+'.',
  'Apron frame use for matched ports is '+labels(Object.entries(counts(matched.map(b=>b.frame))))+'.',
  'Transit objects by dispatch are '+labels(collection('routes'))+'. Counts include both ends of routes and intermediate relay pieces.',
  'Other spawned contacts by type are '+labels(collection('kinds').filter(([k])=>!['planet','station','gate','hole','lane','ring'].includes(k)))+'. These are instances, including logical contacts.',
  '### Scene cross-check',
  rooms.length+' cast scenes contain '+roles.length+' appearances of '+unique(roles).length+' people. '+residents.length+' port rooms have resident lists. The game exports '+calls.length+' landmark keys and '+calls.filter(files=>files.length).length+' have literal member references in the scripts loaded by index.html.'
 ];
 return lines.join('\n\n')+'\n';
}

function search(data,term){
 const has=(...values)=>values.some(v=>String(v??'').toLowerCase().includes(term.toLowerCase()));
 const result=data.leads.filter(l=>has(l.name,...l.files));
 for(const h of data.ships)if(has(h.registry,h.name,...h.variants.map(o=>o.name)))
  result.push({hull:h.id,name:h.name,variants:h.variants.map(o=>o.name),reference:h.study||h.chase});
 for(const [family,items] of group(data.objects,o=>o.family)){
  for(const [,same] of group(items,o=>o.shape)){
   if(same.some(o=>has(o.name,o.registry,o.id)))result.push({family,shared:same.map(o=>o.name)});
  }
 }
 for(const s of data.places){
  const bodies=s.bodies.filter(b=>has(b.id,b.name,b.family,s.system,s.registry));
  const absent=s.absent.filter(b=>has(b.id,s.system,s.registry));
  if(bodies.length||absent.length)result.push({system:s.system,bodies,absent});
 }
 for(const [key,files] of Object.entries(data.landmarkUses))if(has(key,...files))result.push({key,files});
 return result;
}

const marker='<!-- visual-inventory snapshot -->\n';
const [, ,option,query]=process.argv;
if(option==='--help'){
 console.log('visual-inventory.mjs [--json | --find NAME | --check]\nDefault prints the Markdown snapshot to stdout. No files are changed.');
}else{
 if(option&&(!['--json','--check','--find'].includes(option)||option==='--find'&&!query))
  throw Error('Use --help for inventory options');
 const data=inventory();
 if(option==='--json')console.log(JSON.stringify(data,null,2));
 else if(option==='--find')console.log(JSON.stringify(search(data,query),null,2));
 else if(option==='--check'){
  const doc=source('docs/VISUAL-INVENTORY.md');
  if(!doc.endsWith(marker+describe(data)))throw Error('Registry snapshot changed. Review and replace the generated section in docs/VISUAL-INVENTORY.md.');
  if(data.leads.some(l=>l.missing.length))throw Error('Review missing references in --json leads');
  if(!data.artifacts.every(name=>data.objects.some(o=>o.family==='Artifact'&&o.name===name)))throw Error('Artifact and cargo registries diverged');
  if(data.rooms.some(room=>!room.file)||data.places.some(s=>s.bodies.some(b=>b.family==='unresolved')))throw Error('Inspect unresolved source or station draw');
  console.log('Visual inventory matches the current registry snapshot.');
 }else process.stdout.write(marker+describe(data));
}
