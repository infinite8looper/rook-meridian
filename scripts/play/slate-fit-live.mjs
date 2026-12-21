// Recreate the previous source tree without copying the full game or media.
//   mkdir -p "$cache/legacy"
//   git archive 2718770e index.html src | tar -x -C "$cache/legacy"
//   GAME_ROOT="$cache/legacy" node scripts/play/slate-fit-live.mjs "$page/live/before"
//   node scripts/play/slate-fit-live.mjs "$page/live/after"
//   node scripts/play/slate-fit-live.mjs "$page/live" --compare
// For the original study images and registration numbers, use that same
// GAME_ROOT on slate-fit-review and slate-fit-stride render commands.
import {slateStage} from './slate-fit-stage.mjs';
import {mkdirSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const [out,mode]=process.argv.slice(2);
if(!out)throw Error('Pass a frame directory');
mkdirSync(out,{recursive:true});
const at=(x,y,z)=>[x,y,z+1.504928];
const shots=[
 ['push',6],['grips',6,[at(1.12,1.48,-2.16),at(.2,1.13,-1.55),.64]],
 ['caster',6,[at(1.78,.59,-1.87),at(.81,.30,-1.04),.72]],
 ['lift',11.1],['release',11.65],['turn',13.6],['withdraw',15+19/60],['return',15.7],['regrip',16.7]
];
if(mode==='--compare'){
 const rows=shots.map(([name,t,angle])=>{
  const label=name[0].toUpperCase()+name.slice(1);
  const images=['before','after'].map(key=>{
   const file=key+'/'+name+'.png';
   if(!statSync(join(out,file)).size)throw Error('Missing '+file);
   return '<a href="'+file+'"><img src="'+file+'" alt="'+label+' '+key+'"></a>';
  });
  return '<h2>'+label+' · '+t.toFixed(3)+' s'+(angle?' · detail camera':'')+'</h2><div>'+images.join('')+'</div>';
 });
 writeFileSync(join(out,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Slate · Trolley clearance</title>'+
  '<style>body{color:#e5edf1;background:#0e161f;font:16px system-ui;margin:1em}h1,h2{font-size:1.1rem}'+
  'div{display:grid;grid-template-columns:1fr 1fr;gap:.7em}img{width:100%}a{color:#9ae6ec}'+
  'header{position:sticky;top:0;background:#172331;padding:.5em}</style>'+
  '<h1>Slate · Trolley clearance</h1><p>Existing game crew and shot times. Select an image for full resolution. '+
  '<a href="../">Offline cast study</a></p><header><div><strong>Before · 2718770e</strong>'+
  '<strong>Revised trolley and grip</strong></div></header>'+rows.join('')+'</html>');
}else{
 const width=1440,height=810;
 let angle;
 const stage=slateStage({width,height,modifier:{camera(cam){
  if(angle)Object.assign(cam,stage.run('lookAt')(...angle));
 }}});
 for(const [name,time,lens]of shots){
  angle=lens;
  const scene=stage.render(time);
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
   '-i','pipe:0','-frames:v','1',join(out,name+'.png')],{input:scene.pixels});
  console.log(name);
 }
}
