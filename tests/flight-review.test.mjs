import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {writeFlightReview} from '../scripts/play/flight-review.mjs';
import {createHash} from 'node:crypto';
import {reviewStarts,reviewFrameMeter,reviewDrawPhase,reviewDepartureProfile,reviewMountProfile} from '../scripts/play/review-starts.mjs';
import vm from 'node:vm';
import {builtGameFingerprint} from '../scripts/previews/build-fingerprint.mjs';

test('the optional departure profile preserves the render calls and ignores texture cache hits',()=>{
 let now=0;
 class SpaceRenderer{
  cache=new Map();
  mesh(key,ms){now+=ms;this.cache.set(key,true);return key}
  images=new Map();
  tex(path){now+=this.images.has(path)?32:8;this.images.set(path,path);return path}
 }
 const scene={SpaceRenderer,updateFlight(ms){now+=ms},renderWorld(ms,rocks=0){
  now+=ms;for(let i=0;i<rocks;i++)scene.drawContact({kind:'rock',ms:1});
  return ms;
 },drawContact(e){now+=e.ms}};
 for(const name of ['drawHangarInterior','drawHangarShadow','projectorMask','coatedCanopy','windshieldMask','joinSkySeam',
  'getHangarRenderer','openPortVista','prepareGalleryTraffic','parkedLayout','finishApproach','prepareArrivalDeck',
  'stationTransition','approachFrame','overlayFlight','paintPilot','drawCockpitProjector','drawDeckDisplays','showHUD','updateHUD',
  'installDeck','cockpitConsole','deckPage','cockpitHardware','resizeOverlay','drawFlightSymbology',
  'windshieldInk','exposeWindshield','drawProjectorContacts','rasterProjectorInk'])scene[name]=()=>{};
 scene.projectorHullSections=new WeakMap();
 scene.hullWireSections=mesh=>{
  now+=scene.projectorHullSections.has(mesh)?90:5;
  scene.projectorHullSections.set(mesh,4);return 4;
 };
 const report=vm.runInNewContext('('+reviewDepartureProfile+')',scene)(()=>now);
 const r=new SpaceRenderer();
 assert.equal(scene.renderWorld(12),12);
 scene.renderWorld(2);
 assert.equal(r.tex('sky'),'sky');r.tex('sky');
 assert.match(report(),/World 12.0 ms at 0.01 s\nTexture 8.0 ms at 0.02 s · sky/);
 scene.updateFlight(4);
 assert.match(report(),/Flight step 4.0 ms/);
 assert.equal(r.mesh('hauler',9),'hauler');
 r.mesh('hauler',35);
 scene.drawContact({kind:'ship',ms:3});
 assert.match(report(),/New mesh 9.0 ms .* · hauler\nContact 3.0 ms .* · ship/);
 r.showroom=true;r.tex('art/apron.webp');r.tex('art/apron.webp');
 assert.match(report(),/Bay upload 8.0 ms .* · apron.webp/);
 scene.renderWorld(13,7);
 scene.renderWorld(3,9);
 assert.match(report(),/Peak world · rock × 7 · 7.0 ms/);
 const mesh={p:Array(27)};
 assert.equal(scene.hullWireSections(mesh),4);
 assert.equal(scene.hullWireSections(mesh),4);
 assert.match(report(),/Contour 5.0 ms .* · 3 triangles/);
});

test('the private meter follows the local freight rail without a station backdrop',()=>{
 const visit={npcPort:{port:17,phase:'docked'}};
 const scene={mode:'station',world:[{npcPort:{port:4,phase:'launch'}},visit],dockedWalkerRig:()=>({id:17}),dockVista:null,flight:{}};
 const phase=vm.runInNewContext('('+reviewDrawPhase+')',scene);
 assert.equal(phase(),'rail');
 visit.npcPort.phase='launch';
 assert.equal(phase(),'rail launch');
 scene.mode='approach';scene.flight.sequence={kind:'launch'};
 assert.equal(phase(),'launch');
 scene.mode='station';scene.dockedWalkerRig=()=>null;
 assert.equal(phase(),null);
 scene.dockVista={};scene.flight.portRequest={kind:'launch'};
 assert.equal(phase(),'queue');
});

test('the optional review meter separates world draws, browser ticks and hidden tabs',()=>{
 let frame,reset;
 const label={style:{}},document={body:{append(){}},createElement:()=>label,addEventListener:(key,fn)=>{reset=fn}};
 const renderer={finish(value){assert.equal(this,renderer);return value}};
 reviewFrameMeter(renderer,document,fn=>{frame=fn});
 for(let i=0;i<=50;i++){
  if(i%5===0){renderer.finish();assert.equal(renderer.finish(7),7)}
  frame(i*20);
 }
 assert.equal(label.textContent,'10 draws/s · 50 ticks/s · 100 ms max gap\nCanvas · peak 100 ms at 0.1 s · play');
 document.hidden=true;reset();frame(60000);
 document.hidden=false;reset();
 for(let i=0;i<=50;i++){renderer.finish();frame(61000+i*20)}
 assert.equal(label.textContent,'50 draws/s · 50 ticks/s · 20 ms max gap\nCanvas · peak 20 ms at 0.0 s · play');
});

test('the review separates pilot setup from live work even when Chrome delivers a stale first timestamp',()=>{
 let callback,clock=700;
 const label={style:{}},doc={body:{append(){}},createElement:()=>label,addEventListener(){}};
 const r={gl:{},finish(){}};
 let stage='bay';
 reviewFrameMeter(r,doc,fn=>{callback=fn},()=>stage,{now:()=>clock,setup:640});
 for(let i=0;i<=50;i++){
  clock=700+i*20;
  r.finish();callback(i?clock:60);
 }
 assert.match(label.textContent,/50 draws\/s · 50 ticks\/s · 20 ms max gap/);
 assert.match(label.textContent,/peak 20 ms.*bay\nPilot setup 640 ms/);
 for(const [name,dt] of [['bay',180],['launch',40],['launch',10],['flight',50],['flight',720]]){
  stage=name;clock+=dt;r.finish();callback(clock);
 }
 assert.match(label.textContent,/launch peak 50 ms/);
 for(const [name,dt] of [['dock',20],['dock',31],['bay',63],['bay',900]]){
  stage=name;clock+=dt;r.finish();callback(clock);
 }
 assert.match(label.textContent,/approach 31 ms · arrival 63 ms/);
});

test('the launch meter remembers a slow handoff across reporting windows and ignores time in menus',()=>{
 let frame,phase='queue';
 const label={style:{}},document={body:{append(){}},createElement:()=>label,addEventListener(){}};
 const r={gl:{},finish(){}};
 reviewFrameMeter(r,document,fn=>{frame=fn},()=>phase);
 const draw=t=>{r.finish();frame(t)};
 for(let t=0;t<=980;t+=20)draw(t);
 phase='launch';draw(1120);phase='flight';
 for(let t=1140;t<=2120;t+=20)draw(t);
 assert.match(label.textContent,/20 ms max gap\nWebGL · peak 140 ms at 1.1 s · queue → launch/);
 phase=null;frame(2140);phase='bay';
 for(let t=50000;t<=51000;t+=20)draw(t);
 assert.match(label.textContent,/peak 20 ms at 0.0 s · bay/);
});

test('private starts identify the tested bundle and reject an older script under a fresh index',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'review-start-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const code='function validPilotRecord(){return true}';
 const hash=createHash('sha256').update(code).digest();
 const id=hash.toString('hex').slice(0,16),script=path.join(dir,'src/rook-meridian.js');
 fs.mkdirSync(path.dirname(script));
 fs.mkdirSync(path.join(dir,'assets'));
 const theme=path.join(dir,'src/interface-theme.css');
 fs.writeFileSync(theme,'body{color:red}');
 fs.writeFileSync(script,code);
 fs.writeFileSync(path.join(dir,'index.html'),`<head><link rel="stylesheet" href="src/interface-theme.css"><script src="src/rook-meridian.js?v=${id}" defer></script></head><body></body>`);
 const file=path.join(dir,'pilot.json');
 fs.writeFileSync(file,JSON.stringify({pilot:{slot:'classic'}}));
 const starts=[{file,id:'launch',title:'Sable',note:'Check the bearing.'}];
 await reviewStarts(dir,starts);
 const html=fs.readFileSync(path.join(dir,'review-starts.html'),'utf8');
 assert.ok(html.includes('BUILD '+id)&&html.includes('integrity="sha256-'+hash.toString('base64')+'"'));
 const styleHash=createHash('sha256').update(fs.readFileSync(theme)).digest();
 assert.ok(html.includes('interface-theme.css?v='+styleHash.toString('hex').slice(0,16)+'" integrity="sha256-'+styleHash.toString('base64')+'"'));
 const gameId='GAME '+(await builtGameFingerprint(dir)).slice(0,12);
 assert.ok(html.includes(gameId));
 const frame=()=>fs.readFileSync(path.join(dir,'review-landscape.html'),'utf8');
 const landscape=frame();
 assert.ok(landscape.includes(gameId.slice(5))&&landscape.includes('review-starts.html?'));
 assert.deepEqual([...landscape.matchAll(/data-size="(\d+),(\d+)"/g)].map(m=>m.slice(1).map(Number)),[[667,275],[667,375],[844,390]]);
 await assert.rejects(reviewStarts(dir,[{...starts[0],action:['log',42]}]),/sequence of menu actions/);
 await reviewStarts(dir,[{...starts[0],action:['log','wardroll:open']}]);
 assert.ok(fs.readFileSync(path.join(dir,'review-starts.html'),'utf8').includes('"action":["log","wardroll:open"]'));
 fs.writeFileSync(theme,'body{color:green}');
 await reviewStarts(dir,starts);
 const revised=fs.readFileSync(path.join(dir,'review-starts.html'),'utf8');
 assert.ok(!frame().includes(gameId.slice(5)));
 assert.ok(revised.includes('BUILD '+id)&&!revised.includes(gameId)&&!revised.includes(styleHash.toString('base64')));
 fs.writeFileSync(script,'old');
 await assert.rejects(reviewStarts(dir,starts),/different builds/);
});

test('private starts catch media and artwork drift even when the bundle did not change',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'review-launch-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const put=(file,data)=>fs.writeFileSync(path.join(dir,file),data);
 const hash=value=>createHash('sha256').update(value).digest('hex');
 for(const folder of ['src','assets','previews'])fs.mkdirSync(path.join(dir,folder));
 put('src/rook-meridian.js','current');
 put('index.html','<head><script src="src/rook-meridian.js?v='+hash('current').slice(0,16)+'" defer></script></head><body></body>');
 put('assets/works.webp','works');put('previews/sable-departure.mp4','flight');
 const receipt={gameSha256:await builtGameFingerprint(dir),bundleSha256:hash('current'),
  files:{'previews/sable-departure.mp4':hash('flight')}};
 put('previews/captures.json',JSON.stringify(receipt));
 put('pilot.json',JSON.stringify({pilot:{slot:'free'}}));
 const start=()=>reviewStarts(dir,[{file:path.join(dir,'pilot.json'),id:'launch',title:'Launch',note:'Depart.'}]);
 await start();
 put('assets/works.webp','older');
 await assert.rejects(start(),/assets changed/);
 put('assets/works.webp','works');put('previews/sable-departure.mp4','old');
 await assert.rejects(start(),/Capture hash mismatch/);
});

test('the local flight review includes only this run’s frames in capture order',t=>{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'flight-review-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'shots'));
  fs.writeFileSync(path.join(dir,'shots','old.webp'),'');
  const frames = ['z #1','a'].map(name=>({file:path.join(dir,'shots',name+'.webp'),label:'<Orders> & "crew"',note:'Chapter 3'}));
  writeFlightReview(dir,frames,'<script>');
  const html = fs.readFileSync(path.join(dir,'review.html'),'utf8');
  assert.deepEqual([...html.matchAll(/src="([^"]+)"/g)].map(m=>m[1]),['shots/z%20%231.webp','shots/a.webp']);
  assert.match(html,/&lt;Orders&gt; &amp; &quot;crew&quot;/);
  assert.match(html,/href="#frame-02"/);
  assert.doesNotMatch(html,/old.webp|<script>/);
});

test('the painting comparison requires a matching live capture from this flight',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flight-study-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const study={label:'call doubt',title:'Kade & Voll',reference:path.join(dir,'amber #1.webp')};
  const frames=[{label:'call doubt',file:path.join(dir,'flight.webp'),note:'<take>'}];
  writeFlightReview(dir,frames,'Hail',study);
  const read=()=>fs.readFileSync(path.join(dir,'review.html'),'utf8');
  assert.match(read(),/Kade &amp; Voll · Frame 1/);
  assert.match(read(),/amber%20%231.webp/);
  assert.match(read(),/src="flight.webp" alt="Current game capture"/);
  assert.match(read(),/type="range"/);
  assert.match(read(),/aria-label="Magnify detail in both frames"/);
  assert.match(read(),/Show Reference painting/);
  assert.match(read(),/Show Live flight/);
  assert.match(read(),/Restore split/);
  assert.doesNotMatch(read(),/<take>/);
  writeFlightReview(dir,[],'Late arrival',study);
  assert.doesNotMatch(read(),/flight.webp|amber%20|type="range"/);
});

test('Earlier and revised game captures have independent sliders with no stale fallback',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flight-pairs-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const frames=['bed','ram','hatch','hold'].map(label=>({label,file:path.join(dir,label+'.webp')}));
  const pairs=[{label:'ram',referenceLabel:'bed',title:'Cradle "A"'},{label:'hold',referenceLabel:'hatch',title:'Hold'}];
  writeFlightReview(dir,frames,'Shipyard',pairs);
  const read=()=>fs.readFileSync(path.join(dir,'review.html'),'utf8');
  assert.equal(read().match(/type="range"/g).length,2);
  assert.equal(read().match(/data-view="split"/g).length,2);
  assert.match(read(),/id="compare-2"/);
  assert.match(read(),/aria-label="Cradle &quot;A&quot; comparison"/);
  assert.match(read(),/Earlier capture/);
  assert.doesNotMatch(read(),/painting/);
  writeFlightReview(dir,frames.slice(1),'Shipyard',pairs);
  assert.doesNotMatch(read(),/bed.webp/);
  assert.equal(read().match(/type="range"/g).length,1);
});

test('comparison registers a cropped portrait camera before magnifying the reference',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'apron-view-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const frames=[{label:'Apron',file:path.join(dir,'live.png')}];
  const camera={x:-1.05,y:-1.54,width:103.5,height:103.5,focusX:30,focusY:50};
  const view={label:'Apron',title:'Crew',reference:path.join(dir,'crew.webp'),camera};
  writeFlightReview(dir,frames,'Port',[view,{...view,camera:null}]);
  const html=fs.readFileSync(path.join(dir,'review.html'),'utf8');
  assert.ok(html.includes('left:-1.05%;top:-1.54%;width:103.5%;height:103.5%;object-position:30% 50%'));
  assert.equal(html.match(/object-position:/g).length,1);
  camera.focusX=NaN;
  assert.throws(()=>writeFlightReview(dir,frames,'Port',view),/Invalid reference camera/);
});

test('mount diagnostics separate the first draw from pending layout, once per replay',()=>{
 let clock=0,after;
 const stamps=[];
 const scene={flight:{},ui:{getBoundingClientRect(){stamps.push('layout');clock+=2}},
  doAction(){clock+=4;scene.showHUD();return scene.renderBerthView()},
  getComputedStyle(){stamps.push('style');clock++;return {display:'grid'}},
  SpaceRenderer:class{},queueMicrotask(fn){after=fn},
  showHUD(){clock+=3},renderBerthView(){scene.renderWorld();return 42},renderWorld(){clock+=5}};
 for(const name of ['setBackdrop','maneuverStrip','updateHUD','updateManeuverStrip','updateTargetPanel',
  'updateFlightPanelControls','updateWeaponHUD','updateFlightConsole','chaseCam','resizeOverlay',
  'installDeck','cockpitHardware','cockpitConsole','drawDeckDisplays','overlayFlight'])scene[name]=()=>{};
 const report=vm.runInNewContext('('+reviewMountProfile+')',scene)(()=>clock);
 scene.doAction('launch');
 assert.equal(report(),'');
 scene.flight.sequence={kind:'launch'};
 assert.equal(scene.doAction('launch'),42);
 assert.equal(report(),'\nMount HUD 3.00 ms\nWorld 5.00 ms\nRail 5.00 ms\nFirst view 8.00 ms\nAction to draw 12.00 ms');
 assert.deepEqual(stamps,[]);
 after();
 assert.deepEqual(stamps,['style','layout']);
 const complete=report();
 assert.ok(complete.endsWith('\nPending style 1.00 ms\nPending layout 2.00 ms\nAction through layout 15.00 ms'));
 scene.showHUD();scene.renderBerthView();
 assert.equal(report(),complete);
});

test('the booth detail wipe registers both crops against one fresh game frame',async t=>{
 const {reviewHearth}=await import('../scripts/play/review-hearth.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rook-wipe-test-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.mkdirSync(path.join(dir,'assets/art'),{recursive:true});
 fs.writeFileSync(path.join(dir,'assets/art/hearth-bar.webp'),'art');
 fs.writeFileSync(path.join(dir,'review-starts.html'),'pilots');
 await reviewHearth(dir);
 const html=fs.readFileSync(path.join(dir,'review-hearth.html'),'utf8');
 const choices=[...html.matchAll(/data-pair="([^"]*)"/g)].map(([,pair])=>({dataset:{pair},setAttribute(){}}));
 const draws=[],copies=[];
 function canvas(){
   const ctx={drawImage(...args){draws.push(args)},putImageData(...args){copies.push(args)},fillRect(){},
     getImageData(){
       const data=new Uint8ClampedArray(1672*941*4);
       if(ctx.canvas===live)for(let y=366;y<420;y++){
         data.fill(captures===1?104:17,4*(y*1672+1304),4*(y*1672+1333));
       }
       return {data};
     }};
   return ctx.canvas={getContext:()=>ctx};
 }
 const live=canvas(),proof=canvas(),split={value:50},wipe={},delta={};
 const controls={capture:true},comparison={scrollIntoView(){},querySelectorAll:()=>choices};
 const elements={proof,split,wipe,delta,comparison,error:{},caption:{},back:{},sample:{}};
 const document={getElementById:id=>elements[id],querySelectorAll:()=>choices,createElement:()=>live};
 const space={width:1672,height:941,clientWidth:1672,style:{}};
 let captures=0;
 const game={renderHearthArrival(){captures++},document:{getElementById:()=>space}};
 class Image{naturalWidth=1672}
 const compare=html.match(/function compareFrame\(game,controls,source\)[^]*?\n\}/)[0];
 vm.runInNewContext(compare+'\ncompareFrame(game,controls,"art")',{document,Image,game,controls});
 const draw=()=>game.renderHearthArrival(4,{place:'booth',cast:[{role:'rook'}]});
 draw();
 assert.equal(controls.capture,false);
 const select=key=>choices.find(c=>c.dataset.pair===key).onclick();
 select('smile');
 assert.equal(proof.width,366);
 assert.ok(split.disabled);
 wipe.checked=true;wipe.onchange();
 assert.equal(proof.width,182);
 assert.equal(proof.height,123);
 assert.equal(draws.at(-2)[0],live);
 assert.deepEqual(draws.at(-2).slice(1),[465,302,91,123,0,0,91,123]);
 assert.deepEqual(draws.at(-1).slice(1),[556,302,91,123,91,0,91,123]);
 for(const value of [0,100]){
   split.value=value;split.oninput();
   assert.deepEqual(draws.at(-1).slice(1),[465,302,182,123,0,0,182,123]);
   assert.equal(draws.at(-1)[0]===live,value===100);
 }
 delta.checked=true;delta.onchange();
 assert.deepEqual(copies.at(-1).slice(1),[-465,-302]);
 select('fist');
 assert.deepEqual(copies.at(-1).slice(1),[-377,-611]);
 assert.equal(proof.width,198);
 select('fingers');
 assert.deepEqual(copies.at(-1).slice(1),[-1235,-582]);
 assert.equal(proof.height,175);
 select('lips');
 assert.deepEqual(copies.at(-1).slice(1),[-554,-356]);
 assert.equal(proof.width,54);
 assert.equal(proof.height,19);
 select('armor');
 assert.deepEqual(copies.at(-1).slice(1),[-1377,-360]);
 select('stripes');
 assert.deepEqual(copies.at(-1).slice(1),[-966,-360]);
 select('jaw');
 assert.deepEqual(copies.at(-1).slice(1),[-436,-392]);
 assert.match(elements.error.textContent,/Selected area 0\.0/);
 select('seam');
 assert.deepEqual(copies.at(-1).slice(1),[-1224,-417]);
 select('ear');
 assert.deepEqual(copies.at(-1).slice(1),[-1304,-366]);
 assert.match(elements.error.textContent,/Selected area 104\.0 .*29 × 54 pixels/);
 delta.checked=false;delta.onchange();
 assert.equal(split.disabled,false);
 select('');
 assert.ok(wipe.disabled&&proof.width===1672&&proof.height===941);
 assert.equal(captures,1);
 controls.capture=true;draw();
 assert.equal(captures,2);
 assert.match(elements.error.textContent,/Full frame/);
 select('ear');
 assert.match(elements.error.textContent,/Selected area 17\.0/);
 assert.equal(draws.filter(args=>args[0]===space).length,2);
});

test('Hearth detail controls zoom the reference without restarting the live pilot',async t=>{
 const {reviewHearth}=await import('../scripts/play/review-hearth.mjs');
 const site=fs.mkdtempSync(path.join(os.tmpdir(),'rook-hearth-compare-'));
 t.after(()=>fs.rmSync(site,{recursive:true,force:true}));
 fs.mkdirSync(path.join(site,'assets/art'),{recursive:true});
 fs.writeFileSync(path.join(site,'assets/art/hearth-bar.webp'),'art');
 fs.writeFileSync(path.join(site,'review-starts.html'),'pilots');
 await reviewHearth(site);
 const html=fs.readFileSync(path.join(site,'review-hearth.html'),'utf8');
 assert.match(html,/data-pair="jacket"[^>]*>Rook’s jacket/);
 assert.match(html,/data-pair="patrol"[^>]*>Kade’s harness/);
 const buttons=[...html.matchAll(/data-view="([^"]+)">([^<]+)/g)].map(([,view,textContent])=>({
  dataset:{view},textContent,click(){this.onclick()},setAttribute(k,v){this[k]=v}
 }));
 for(const start of ['askkade','nightdesk','unknown']){
  const loads=[],rect={},reference={querySelector:()=>rect,setAttribute(k,v){this[k]=v}};
  rect.setAttribute=reference.setAttribute;
  const match={setAttribute:reference.setAttribute},slide={},shift={},ui={style:{}},hud={};
  const marrRef={},boothRef={},slow={},live={},scrub={max:"240"},instant={},reach={},take={},listen={},transcript={};
  let audio;
  class Audio{
   constructor(clip){audio=this;this.clip=clip;this.currentTime=0}
   async play(){this.paused=false}
   pause(){this.paused=true}
  }
  let clock=100;
  const game={lookAt:(eye,at,fov,up)=>({eye,at,fov,up}),
   arrivalActor:({role},age,query)=>{
    assert.equal(query.measureHead,true);
    return {origin:[role==='kade'?3:7,age,0],basis:[[1,0,0],[0,1,0],[0,0,1]],scale:1};
   },
   hearthBarParty:(place,t,...line)=>({place,t,age:t,line,cast:[{role:'rook'},{role:'kade'},{role:'bartender'}],camera:{fov:.43,boothLight:1}})};
  const frame={set src(v){loads.push(v)},contentWindow:game,contentDocument:{getElementById:key=>key==='ui'?ui:null}};
  const document={querySelector:k=>k==='iframe'?frame:reference,getElementById:k=>({marrRef,boothRef,hud,match,slide,shift,slow,live,scrub,instant,reach,take,listen,transcript}[k]||{}),querySelectorAll:()=>buttons};
  const lens=vm.runInNewContext(html.match(/<script>([^]*?)<\/script>/)[1]+'\nlens',{Audio,URLSearchParams,location:{search:'?start='+start+(start==='askkade'?'&perform=marr':'')},document,performance:{now:()=>clock}});
  frame.onload();
  if(start==='askkade'){
   const preview=game.hearthBarParty('booth',4);
   assert.equal(preview.place,'counter');
   assert.equal(preview.line[0],'Olin Marr');
   assert.equal(instant.textContent,'0.00 s');
   assert.equal(audio,undefined);
   live.onclick();
   assert.equal(game.hearthBarParty('booth',4).place,'booth');
  }
  hud.onclick();
  assert.equal(ui.style.visibility,'hidden');
  assert.equal(reference.viewBox,'0 0 1672 941');
  const mug=buttons.find(b=>b.textContent==='Mug and hand');
  mug.onclick();
  assert.equal(reference.viewBox,[rect.x,rect.y,rect.width,rect.height].join(' '));
  assert.ok(+rect.width<600&&mug['aria-pressed']==='true'&&buttons[0]['aria-pressed']==='false');
  const shot=(place='booth')=>game.hearthBarParty(place,2.63);
  assert.equal(shot().camera.fov,.43);
  const dialogue=place=>game.hearthBarParty(place,12,'Elias Rook','Ask Kade',2,54);
  lens.capture=true;
  assert.deepEqual(dialogue('booth').line,['','',4,4]);
  assert.equal(dialogue('booth').t,4);
  assert.equal(dialogue('counter').t,12);
  lens.capture=false;
  assert.deepEqual(dialogue('booth').line,['Elias Rook','Ask Kade',2,54]);
  match.onclick();
  assert.equal(match['aria-pressed'],'true');
  assert.equal(shot().camera.fov,.135);
  assert.equal(shot().camera.boothLight,1);
  assert.equal(shot().t,2.63);
  assert.equal(shot('counter').camera.fov,.43);
  assert.equal(reach.disabled,true);
  shot();slow.onclick();clock+=7200;
  assert.equal(shot().t,1.8);
  assert.equal(instant.textContent,'1.80 s');
  assert.equal(scrub.value,108);
  scrub.value=121;scrub.oninput();clock+=5000;
  assert.equal(shot().t,121/60);
  assert.equal(shot().camera.fov,.135);
  lens.capture=true;assert.equal(shot().t,4);lens.capture=false;
  assert.equal(shot().t,121/60);
  scrub.value=240;scrub.oninput();
  assert.equal(shot().t,4);
  assert.equal(instant.textContent,'4.00 s');
  live.onclick();
  assert.equal(shot().t,2.63);
  buttons.find(b=>b.textContent==='Crossed hands').onclick();
  assert.equal(reference.viewBox,'1086 527 514 242');
  assert.equal(shot().camera.fov,.137);
  slow.onclick();clock+=13000;
  assert.equal(shot().t,3.25);
  clock+=4000;
  assert.equal(shot().t,4);
  assert.equal(instant.textContent,'4.00 s');
  assert.equal(shot('counter').t,2.63);
  assert.equal(shot().t,2.63);
  assert.equal(instant.textContent,'Live');
  take.value='1';take.onchange();
  assert.equal(lens.label,'Kade');
  assert.match(transcript.textContent,/missing freight/);
  listen.onclick();
  audio.currentTime=.77;clock+=3000;
  assert.equal(shot().line[2],.77);
  assert.equal(shot().line[0],'Kade');
  assert.equal(shot().camera.fov,.225);
  for(const [label,x,h,fov] of [['Kade head-on',3,.105,.405],['Rook head-on',7,.105,.405],
    ['Kade eye detail',3,.154,.176],['Rook eye detail',7,.1454,.176]]){
   buttons.find(b=>b.textContent===label).onclick();
   const camera=shot().camera;
   assert.equal(camera.at[0],x);
   assert.equal(camera.eye[1],4+.77+h);
   assert.equal(camera.fov,fov);
   assert.equal(camera.eye[0],x);
   assert.equal(camera.up[1],1);
   shift.value='36';shift.oninput();
   assert.ok(shot().camera.eye[0]>x);
   assert.equal(shot().line[2],.77);
  }
  lens.capture=true;assert.equal(shot().line[0],'');assert.equal(shot().camera.fov,.43);lens.capture=false;
  scrub.value=93;scrub.oninput();
  assert.ok(audio.paused);
  assert.equal(shot().line[2],1.55);
  take.value='4';take.onchange();listen.onclick();
  assert.equal(shot().line[0],'Elias Rook');
  assert.equal(lens.label,'Rook');
  const boothAudio=audio;
  take.value='10';take.onchange();
  assert.ok(boothAudio.paused&&boothRef.hidden&&!marrRef.hidden);
  assert.equal(shot().place,'counter');
  assert.equal(shot().line[0],'Olin Marr');
  assert.equal(shot().camera.fov,.45);
  listen.onclick();audio.currentTime=6.74;
  assert.equal(shot().line[2],6.74);
  lens.capture=true;assert.equal(shot().place,'booth');lens.capture=false;
  live.onclick();assert.ok(audio.paused);
  assert.ok(!boothRef.hidden&&marrRef.hidden);
  assert.equal(shot().place,'booth');
  assert.equal(shot().t,2.63);
  assert.equal(lens.enabled,false);
  buttons.find(b=>b.textContent==='Crossed hands').onclick();
  match.onclick();
  const initial=shot().camera.eye[2];
  shift.value='26';shift.oninput();
  assert.equal(shot().camera.eye[2],initial+.26);
  assert.equal(slide.hidden,false);
  hud.onclick();assert.equal(ui.style.visibility,'');
  assert.equal(shot().camera.fov,.43);
  assert.equal(slide.hidden,true);
  assert.equal(loads.length,1);
  assert.equal(loads[0],'review-starts.html?v='+createHash('sha256').update('pilots').digest('hex').slice(0,16)+'&start='+(start==='askkade'?start:'nightdesk'));
 }
});
