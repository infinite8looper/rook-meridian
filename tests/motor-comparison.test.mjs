import test from 'node:test';
import {paintedJoints} from '../scripts/play/motor-joint-review.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync('scripts/play/motor-blocking.html.in','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Exercise the exported viewer's controller without a browser or audio
// device. Decoder seeking and playback still require visual review.
async function page(time=0,{silent=true,voice=true,grip=false,rook=false}={}){
 const elements={};
 function element(){
  return {childNodes:[],append(n){this.childNodes.push(n)},setAttribute(k,v){this[k]=v},
   insertAdjacentHTML(_where,xml){this.html=(this.html||'')+xml},
   style:{setProperty(k,v){this[k]=v}},hidden:false,value:'',paused:true,
   pause(){this.paused=true},play(){this.paused=false;this.onplay()}};
 }
 for(const [,id] of html.matchAll(/\bid="(\w+)"/g))elements[id]=element();
 elements.clip.hidden=true;elements.clip.muted=true;elements.player.hidden=true;
 elements.region.value='wide';elements.rate.value='1';
 const data={time,keys:[['','Opening',0],['attention/','Looking down',1.06],['slide/','Sliding the key',2.65]],
  measured:{kadeeyeL:{target:[3,7],actual:[23,18],error:23}},
  surfaces:{kadeLidsL:{target:[3,7],actual:[5,7],delta:[2,0]}}};
 const document={getElementById:id=>elements[id],createElement:element,addEventListener(){}};
 const fetch=async path=>path==='marks.json'?{json:()=>data}:{ok:path.endsWith('rook/index.html')?rook:path.endsWith('grip/index.html')?grip:path.endsWith('voice.mp4')?voice:silent};
 runInNewContext(script,{document,fetch,requestAnimationFrame(){}});
 await new Promise(resolve=>setImmediate(resolve));
 return elements;
}

test('the review holds the selected guide while stepping and only plays on request',async()=>{
 const ui=await page(1.06);
 assert.equal(ui.clip.src,'../voice.mp4');
 assert.equal(ui.clip.paused,true);
 assert.equal(ui.clip.muted,true);
 assert.equal(+ui.frame.value,64);
 assert.equal(+ui.frame.max,159);
 assert.match(ui.dots.html,/cx="5" cy="7"/);
 ui.region.value='kade';ui.region.onchange();
 assert.match(ui.scene.style.transform,/scale\(2.25\)/);
 assert.ok(Math.abs(parseFloat(ui.scene.style['--at'])-(53+50/2.25))<.001);
 ui.next.onclick();
 assert.equal(+ui.frame.value,65);
 assert.equal(ui.marks.disabled,true);
 assert.equal(ui.clip.paused,true);
 assert.equal(Math.floor(ui.clip.currentTime*60),65);
 ui.prev.onclick();assert.equal(+ui.frame.value,64);
 ui.frame.value=159;ui.next.onclick();assert.equal(+ui.frame.value,159);
 ui.rate.value='.25';await ui.play.onclick();
 assert.equal(+ui.frame.value,0);assert.equal(ui.clip.paused,false);
 assert.equal(ui.clip.playbackRate,.25);
 ui.sound.onclick();assert.equal(ui.clip.muted,false);
 ui.still.onclick();
 assert.ok(ui.clip.hidden&&ui.clip.paused);
 assert.equal(ui.marks.disabled,false);
 assert.equal(+ui.frame.value,64);
});
test('the review also supports silent films and stand-alone stills',async()=>{
 const silent=await page(0,{voice:false});
 assert.equal(silent.clip.src,'turn.mp4');assert.ok(silent.sound.hidden);
 silent.prev.onclick();assert.equal(+silent.frame.value,0);
 const still=await page(0,{voice:false,silent:false});
 assert.ok(still.player.hidden);assert.ok(still.clip.hidden);
});

test('the grip inspection link follows the capture from any key',async()=>{
 const visible=await page(2.2,{grip:true});
 assert.equal(visible.grip.href,'../grip/index.html');
 assert.equal(visible.gripLink.hidden,false);
 assert.equal(visible.rookLink.hidden,true);
 const listener=await page(1.06,{rook:true});
 assert.equal(listener.fist.href,'../rook/index.html');
 assert.equal(listener.rookLink.hidden,false);
 assert.equal(listener.gripLink.hidden,true);
 const missing=await page(0);
 assert.equal(missing.gripLink.hidden,true);
});

test('speech alignment keeps the film fixed and switches the reported lip and chin offsets',()=>{
 const template=readFileSync('scripts/play/motor-proportions.html.in','utf8');
 const code=template.match(/<script>([\s\S]*?)<\/script>/)[1];
 const items={},el=id=>items[id]??={setAttribute(k,v){this[k]=v}};
 const row={painting:'rounded-guide.png',render:'vowel-rounded.png',prior:null,raw:9,adjusted:3,
  matrix:[1,0,0,1,5,0],offsets:[[[8,2],[7,-1]],[[3,2],[2,-1]]],points:[]};
 el('actor').value='kade';el('pose').value='159';el('ear').checked=true;
 runInNewContext(code.replace('__DATA__',JSON.stringify({'kadevowel-rounded':row})),
  {document:{getElementById:el},location:{hash:'#vowel-rounded'}});
 assert.equal(el('pose').value,'vowel-rounded');
 assert.equal(el('painting').href,row.painting);
 assert.equal(el('detail').hidden,true);
 assert.equal(el('fit').disabled,false);
 assert.equal(el('error').textContent,'Mean distance · 9 px');
 assert.match(el('chin').textContent,/7 px right, 1 px up/);
 assert.match(el('lips').textContent,/8 px right, 2 px down/);
 el('fit').checked=true;el('fit').onchange();
 assert.equal(el('transform').transform,'matrix(1 0 0 1 5 0)');
 assert.equal(el('render').href,row.render);
 assert.match(el('lips').textContent,/3 px right, 2 px down/);
 assert.match(el('chin').textContent,/2 px right, 1 px up/);
});

test('lip inspection aligns the painted contours once and never moves the rendered image',()=>{
 const template=readFileSync('scripts/play/motor-proportions.html.in','utf8');
 const code=template.match(/<script>([\s\S]*?)<\/script>/)[1];
 const items={},el=id=>items[id]??={setAttribute(k,v){this[k]=v}};
 const rim=(x,gap,distance)=>({loops:[0,1].map(i=>
  Array.from({length:20},(_,j)=>[x+j,350+i])),gap,distance});
 const row={painting:'a.png',render:'b.png',matrix:[1,0,0,1,5,0],points:[],
  offsets:[[[8,2],[7,-1]],[[3,2],[2,-1]]],ear:[{target:[1100,230],actual:[1101,230],delta:[1,0]}],
  mouth:[rim(1150,7,8),rim(1158,6,0),rim(1155,7,3)]};
 el('actor').value='kade';el('dots').checked=true;
 runInNewContext(code.replace('__DATA__',JSON.stringify({kade159:row})),
  {document:{getElementById:el},location:{hash:'#159/lips'}});
 const view=el('current').viewBox;
 assert.equal(view,'1083 296 160 130');
 assert.equal(el('reference').viewBox,view);
 assert.equal(el('lipDetail').hidden,false);
 assert.match(el('placement').textContent,/8 px/);
 assert.match(el('shape').textContent,/3 px/);
 assert.match(el('opening').textContent,/7 px painted, 6 px rendered/);
 assert.match(el('diff').innerHTML,/M1150 350/);
 el('fit').checked=true;el('fit').onchange();
 assert.equal(el('current').viewBox,view);
 assert.equal(el('transform').transform,'matrix(1 0 0 1 5 0)');
 assert.match(el('guide').innerHTML,/M1150 350/);
 assert.match(el('diff').innerHTML,/M1155 350/);
 assert.match(el('diff').innerHTML,/M1158 350/);
 assert.equal(el('diff').innerHTML.match(/<path/g).length,4);
 el('dots').checked=false;el('dots').onchange();
 assert.equal(el('guide').innerHTML+el('diff').innerHTML,'');
 el('ear').checked=true;el('ear').onchange();
 assert.equal(el('mouth').checked,false);
 assert.equal(el('lipDetail').hidden,true);
 el('mouth').checked=true;el('mouth').onchange();
 assert.equal(el('ear').checked,false);
 assert.equal(el('current').viewBox,view);
});

test('the motion review keeps seconds intact across two different marker rates',()=>{
 const page=readFileSync('scripts/play/motor-traces.html.in','utf8');
 const series=(hz,mid)=>({hz,mid,paths:mid.map(m=>
  Array.from({length:2*hz},(_,i)=>Math.min(1,i/(2*m))))});
 const data=[[series(60,[50,53,72]),series(120,[79,108,68])],
  [series(60,[52,55,54]),series(120,[81,100,82])]];
 const source=page.split('<script>')[1].split('</script>')[0].replace('/*TRACKS*/',JSON.stringify(data));
 const controls={},buttons=[],charts=[];
 const el=id=>controls[id]??={setAttribute(k,v){this[k]=v},append(b){buttons.push(b)},
  insertAdjacentHTML(_,chart){charts.push(chart)}};
 const video={currentTime:0,playbackRate:1,pause(){},play(){},requestVideoFrameCallback(cb){this.show=cb}};
 const document={getElementById:el,querySelector:()=>video,createElement:()=>({style:{}})};
 runInNewContext(source,{document});
 assert.match(charts[0],/Head \+367 ms/);
 assert.match(charts[1],/Head -92 ms/);
 assert.match(charts[1],/Forearm \+242 ms/);
 assert.equal(el('cursor0').visibility,'hidden');
 buttons[0].onclick();video.onseeked();
 assert.equal(el('scrub').value,110);
 assert.equal(el('cursor0').transform,'translate(276 0)');
 for(let i=0;i<160;i++){
  video.show(0,{mediaTime:i/60});
  assert.equal(el('scrub').value,i);
  assert.equal(el('cursor0').transform,el('cursor1').transform);
 }
 buttons[2].onclick();video.onseeked();
 assert.equal(el('scrub').value,132);
 el('distance').checked=true;el('distance').onchange();
 assert.match(charts[2],/Head \+33 ms/);
 assert.match(charts[3],/Head \+8 ms/);
 buttons[5].onclick();video.onseeked();
 assert.equal(el('scrub').value,114);
 assert.equal(el('cursor0').transform,el('cursor1').transform);
 el('slow').onclick();assert.equal(video.playbackRate,.25);
 el('slow').onclick();assert.equal(video.playbackRate,1);
});

test('a shoulder mark links the displayed frame and panel, independent of screen size',async()=>{
 const {frameMark}=await import('../scripts/play/motor-frame-mark.mjs');
 const pin={style:{}},link={},mark={setAttribute(){}},place={hidden:true,
  getBoundingClientRect:()=>({left:40,top:20,width:800,height:320})};
 const el=id=>({dot:pin,marked:link,place,mark})[id];
 const video={currentTime:9.2,readyState:0};
 let selected=-1,guide=-1;
 const host={location:{hash:'#frame=132&x=7820&y=3000'},
  document:{querySelectorAll:()=>[{dataset:{frame:'0'}},{dataset:{frame:'132'}}]},
  addEventListener(name,listener){this[name]=listener}};
 const display=frameMark(video,el,n=>{selected=n},159,host,b=>{guide=+b.dataset.frame});
 assert.equal(selected,-1);
 video.onloadedmetadata();
 assert.equal(selected,132);
 display(132);
 assert.deepEqual([pin.hidden,pin.style.left,pin.style.top],[false,'78.2%','30%']);
 display(133);
 assert.equal(pin.hidden,true);
 mark.onclick();
 assert.equal(selected,133);
 assert.equal(place.hidden,false);
 place.onclick({clientX:240,clientY:260});
 assert.equal(link.href,'#frame=133&x=2500&y=7500');
 assert.match(link.textContent,/earlier/);
 assert.equal(pin.hidden,false);
 assert.equal(place.hidden,true);
 host.location.hash='#frame=160';
 host.hashchange();
 assert.equal(selected,133);
 host.location.hash='#frame=119';
 host.hashchange();
 assert.equal(selected,119);
 assert.equal(guide,132);
 assert.ok(pin.hidden&&link.hidden);
 mark.onclick();
 video.onplay();
 assert.ok(place.hidden);
});

test('the sleeve comparison overlays only the displayed painted pose and clears on playback',async()=>{
 const {paintingMix}=await import('../scripts/play/motor-frame-mark.mjs');
 const nodes={mix:{value:0},opacity:{},guide0:{},guide132:{},paintLayer:{style:{}}};
 const events={},video={paused:true,seeking:false,addEventListener:(k,f)=>events[k]=f};
 const display=paintingMix(video,id=>nodes[id],[[0,'Opening'],[132,'Reach']]);
 const {mix,guide0,guide132,paintLayer}=nodes;
 assert.equal(mix.disabled,false);
 mix.value='63';mix.oninput();
 assert.equal(guide0.hidden,false);
 assert.equal(guide132.hidden,true);
 assert.equal(paintLayer.style.opacity,.63);
 video.seeking=true;events.seeking();
 assert.ok(mix.disabled&&guide0.hidden&&guide132.hidden);
 video.seeking=false;display(131);
 assert.ok(mix.disabled);
 display(132);
 assert.equal(mix.disabled,false);
 mix.value='100';mix.oninput();
 assert.ok(guide0.hidden&&!guide132.hidden);
 video.paused=false;events.play();
 assert.ok(guide132.hidden&&mix.disabled);
 video.paused=true;events.pause();
 assert.equal(paintLayer.style.opacity,0);
 assert.equal(mix.disabled,false);
});

test('painted joints appear only on a paused, independently registered pose',()=>{
 const video=Object.assign(new EventTarget(),{paused:true,seeking:false});
 const layers={};
 const show=paintedJoints(video,id=>layers[id]={style:{}});
 const visible=()=>Object.keys(layers).filter(id=>layers[id].style.display!=='none');
 show(0);
 assert.deepEqual(visible(),['estimate0']);
 show(64);
 assert.deepEqual(visible(),[]);
 show(132);
 assert.deepEqual(visible(),['estimate132']);
 video.paused=false;
 video.dispatchEvent(new Event('play'));
 show(159);
 assert.deepEqual(visible(),[]);
 video.paused=true;
 video.seeking=true;
 video.dispatchEvent(new Event('pause'));
 assert.deepEqual(visible(),[]);
 video.seeking=false;
 video.dispatchEvent(new Event('seeked'));
 assert.deepEqual(visible(),['estimate159']);
 show(158);
 assert.deepEqual(visible(),[]);
});
