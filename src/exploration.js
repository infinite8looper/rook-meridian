/* Persistent unique discoveries, separate from cargo ownership. */
function spawnArtifacts(){
 p.artifacts=p.artifacts||{};
 for(const a of U.artifacts.filter(a=>a.system===p.system&&!p.artifacts[a.id])){
  const rand=seeded(a.id),pos=chartedEisenmark()&&a.name==='Cinder Tablet'?[-51280,230,-26310]:a.id===warClaim.id&&chartedVeil()?V.add(veilGrave,[50,50,-80]):a.pos?.slice()||[-1400-rand()*500,180+rand()*220,-700-rand()*900];
  const site=chartedDawnWorlds()&&dist(pos,dawnSun.pos)<dawnSun.atmosphere?V.add(dawnAnchorage,pos):pos;
  add('wreck','Uncharted signal · '+a.name,site,{entry:a.id,artifact:a.id,loot:a.name,amount:1,scale:5.1,r:14,model:a.model??29,roll:.6,yaw:rand()*6});
  const loose=p.looseArtifacts?.[a.id];
  if(Array.isArray(loose)&&loose.length===3&&loose.every(Number.isFinite))spawnLooseArtifact(a,loose);
 }
}
function spawnLooseArtifact(a,pos){
 return add('salvage',a.name,pos.slice(),{artifactCase:a.id,r:2,scale:1.5});
}
function recoverArtifact(site){
 const a=U.artifacts.find(a=>a.id===site.artifact);
 if(!a||p.artifacts?.[a.id]||dist(flight.pos,site.pos)>fieldRange(site))return;
 if(load()>=holdSize()){notify('One cargo unit required to recover this artifact.');return}
 let piece=world.find(e=>e.artifactCase===a.id&&!e.dead);
 if(!piece){
  // Release on the near side of the hull so the tractor draws the piece clear of the wreck.
  const direction=V.sub(tractorOrigin(),site.pos),axis=V.len(direction)?V.unit(direction):[0,1,0];
  const mesh=shipMesh(site.model),outer=contactTree(mesh).radius*site.scale+2;
  const from=V.add(site.pos,V.mul(axis,outer));
  const hit=orientedMeshContact(mesh,site.pos,V.basis(site.yaw,site.pitch,site.roll),site.scale,from,V.mul(axis,-1),outer);
  const pos=hit?V.add(from,V.mul(axis,2-hit.distance)):from;
  piece=spawnLooseArtifact(a,pos);(p.looseArtifacts??={})[a.id]=pos;
 }
 flight.auto=null;focusId=piece.id;
 if(!inTractorRange(piece)){notify(a.name+' is loose · approach within tractor range.');return}
 startSalvageTractor(piece);save();
}
function collectArtifact(piece){
 const a=U.artifacts.find(a=>a.id===piece.artifactCase);
 if(!a||piece.dead||p.artifacts?.[a.id]||load()>=holdSize())return;
 (p.artifacts??={})[a.id]={system:p.system,recoveredAt:Date.now()};
 p.cargo[a.name]=(p.cargo[a.name]||0)+1;delete p.looseArtifacts[a.id];piece.dead=true;
 const site=world.find(e=>e.artifact===a.id);if(site)site.dead=true;
 if(a.id===wardSpool.id){
  const signal=world.find(e=>e.wardSignal);
  if(signal)removeWaypoint(signal.id);
 }
 log('Artifact recovered · '+a.name);sound('tractor');say(a.lore,'Ship computer');notify('Discovery archived · '+a.name,5000);save();
}
function artifactArchive(){const found=U.artifacts.filter(a=>p.artifacts?.[a.id]);return '<div class="section"><h2>Discovery archive · '+found.length+' / '+U.artifacts.length+'</h2><p>Follow uncharted signals in Contacts. Approach a signal and press '+esc(pilotKey('KeyE'))+' or '+esc(pilotKey('KeyB'))+' to release its artifact. If the beam breaks, select the loose piece and press Shift+'+esc(pilotKey('KeyB'))+' within 1.5 km. Sell recovered cargo at a commodity exchange; its research record stays here.</p>'+found.map(a=>'<article class="card"><h3>'+esc(a.name)+'</h3><p>'+esc(a.lore)+'</p><small>Recovered in '+esc(a.system)+'</small></article>').join('')+'</div>'}
function discoveryRumor(index=barIndex){
 if(chartedOuterWrecks()){
  const missing=frontierSurveys[p.system].filter(s=>!s.needs||p[s.needs]).filter(s=>s.gun||s.cargo||s.turret?!p.discovered?.[p.system+'/'+s.name]:!p.notebook?.[JSON.stringify(['wreck',[p.system,s.name]])]);
  if(missing.length){
   const s=missing[index%missing.length];
   if(s.rumor)return s.rumor;
   return ({'Pearl Diver':'“Look north of the Freeport, where the ice turns blue. That pilot took a hunter through the crystals and never came back.”','Long Winter':'“Ferrybank, south of the Freeport. The ore boat went in five hundred metres above the plane. I still have her claim on the books.”','Gannet Survey':'“Our surveyors went east. They sent twenty specimen numbers back from Sedge Sound. We never got the specimens.”','Red Ledger':'“A hunter dropped off the southern watch in the green dust. Take batteries. Reedmarsh set my radiation badge off inside the lock.”'})[s.name];
  }
 }
 if(p.system==='Omicron Gamma'&&p.crownBurialChart){
  if(!p.crownStores)return 'The yard clerk has sixteen spaces ruled in her ledger. “We used to send the new pilots up to the green fold. If a ship made it back we put its name here.” Every space is empty.';
  if(!p.crownStores[17])return 'An old fitter remembers Last Wager. “She went looking for those boys in the wrong cloud. Follow the ochre dust west. Her turret came from this yard. I still have the collar number.”';
 }
 if(p.system==='Omicron Alpha'&&p.dawnBurialChart&&index%4===2){
  if(p.alboradaRegister)return 'The woman who keeps the landing books takes a long look at the two columns you copied. “One of those people flew the boat. The other was asleep in my grandmother’s berth. She always set a place for both.”';
  return 'The landing clerk draws a bell on your receipt. “That is the open engine. Come in from astern. My grandmother said you could still see the berth plates from the aisle.”';
 }
 if(p.system==='Omicron Alpha'&&p.dawnBurialChart&&!p.dawnStores)return 'A Castaway pilot at the bar lowers her glass. “Twenty-three radios out by the uncharted fold and not a voice on any of them. Look east of the passage. Some of those cradles are still sealed.”';const a=U.artifacts.find(a=>a.system===p.system&&!p.artifacts?.[a.id]);return a?'Survey crews report an uncharted signal in this system. Sweep the outer system for '+a.name+'; it will appear in Contacts within sensor range. Reserve one unit of cargo space.':null}
