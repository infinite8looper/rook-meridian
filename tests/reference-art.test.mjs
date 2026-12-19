import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {referenceSet,digest} from '../scripts/play/reference-set.mjs';
import {pixelReport} from '../scripts/play/compare-reference.mjs';

const scratch=t=>{
 const path=mkdtempSync(join(tmpdir(),'rook-art-'));
 t.after(()=>rmSync(path,{recursive:true,force:true}));
 return path;
};
function review(directory,site,...source){
 execFileSync(process.execPath,['scripts/play/review-reference.mjs',directory,site,...source],{stdio:'pipe'});
 const html=readFileSync(join(site,'neutral.html'),'utf8');
 new Script(html.split('<script>')[1].split('</script>')[0]);
 return html;
}

test('Rook review preserves 14 native views and the original feedback namespace',t=>{
 const dir='docs/art-reference/hearth/rook-01',site=scratch(t);
 const {images}=referenceSet(dir);
 assert.deepEqual(images.map(i=>i.cells.length),[6,6,2]);
 assert.match(review(dir,site),/Elias Rook · Reference art/);
 assert.equal(digest(readFileSync(join(site,'neutral.json'))).slice(0,16),'d31d9b2477d2f0f9');
 for(const image of images)assert.deepEqual(readFileSync(join(site,'still-rook-sheet-'+image.name+'.png')),image.bytes);
});

test('a vehicle can use its own tab names, with protection against changed or clipped references',t=>{
 const dir=scratch(t),site=scratch(t);
 const bytes=readFileSync('docs/art-reference/hearth/rook-01/body.png');
 const ref={role:'scout-3',title:'Scout',sheets:{keel:'Keel view'},hashes:{keel:digest(bytes)}};
 const save=()=>writeFileSync(join(dir,'reference.json'),JSON.stringify(ref));
 writeFileSync(join(dir,'keel.png'),bytes);
 save();
 assert.match(review(dir,site),/Keel view/);
 ref.rects={keel:[[100,0,2172,724]]};
 save();
 assert.throws(()=>referenceSet(dir),/outside/);
 delete ref.rects;
 ref.hashes.keel='stale';
 save();
 assert.throws(()=>referenceSet(dir),/differs/);
});

test('pixel comparisons use native coordinates, including alpha and pixels at the edges',()=>{
 const sheet=new Uint8Array(4*4*4),rect=[1,2,3,2],image=new Uint8Array(3*2*4);
 sheet[0]=9;
 sheet[63]=255;
 image[23]=255;
 assert.equal(pixelReport(sheet,4,rect,image).differentPixels,0);
 image[0]=6;
 image[23]=1;
 assert.deepEqual(pixelReport(sheet,4,rect,image),{pixels:6,differentPixels:2,meanAbsoluteRGB:6/18,
   meanAbsoluteAlpha:254/6,maxDelta:254,worstPixel:[2,1],bounds:[0,0,3,2]});
 assert.throws(()=>pixelReport(sheet,4,rect,image.slice(1)),/size/);
});

test('comparison CLI requires every view and rejects a one-channel difference',t=>{
 if(spawnSync('ffmpeg',['-version']).error)return t.skip('ffmpeg not installed');
 const dir=scratch(t);
 function png(name,values){
   const bytes=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',values.length/4+'x1',
     '-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:Buffer.from(values)});
   writeFileSync(join(dir,name+'.png'),bytes);
   return digest(bytes);
 }
 const a=[1,2,3,255],b=[5,6,7,255];
 const hash=png('bay',[...a,...b]);
 writeFileSync(join(dir,'reference.json'),JSON.stringify({role:'bay',title:'Bay',sheets:{bay:'Bay doors'},
   hashes:{bay:hash},rects:{bay:[[0,0,1,1],[1,0,1,1]]}}));
 const run=(...args)=>spawnSync(process.execPath,['scripts/play/compare-reference.mjs',dir,dir,...args],{encoding:'utf8'});
 png('bay-1',a);
 assert.equal(run().status,2);
 png('bay-2',[...b,...b]);
 assert.match(run().stderr,/must measure/);
 png('bay-2',b);
 assert.equal(run().status,0);
 png('bay-2',[5,6,8,255]);
 // Camera, lighting and texture edits also start clean feedback even
 // when geometry, file names and image dimensions have not changed.
 const revision=scratch(t),site=scratch(t);
 const capture=()=>{
   const hashes={};
   for(const name of ['bay-1','bay-2']){
     const bytes=readFileSync(join(dir,name+'.png'));
     hashes[name]=digest(bytes);
     writeFileSync(join(revision,name+'.png'),bytes);
   }
   writeFileSync(join(revision,'reference.json'),JSON.stringify({role:'bay',title:'Bay model',geometry:'unchanged',
     sheets:{'bay-1':'Left','bay-2':'Right'},hashes}));
 };
 capture();
 const htmlModel=review(revision,site,dir);
 assert.match(htmlModel,/Compare with artwork/);
 assert.doesNotMatch(htmlModel,/Imagegen references/);
 const before=readFileSync(join(site,'neutral.json'),'utf8');
 const output=join(dir,'inspection.html');
 const changed=run(output);
 const html=readFileSync(output,'utf8');
 new Script(html.split('<script>')[1].split('</script>')[0]);
 assert.match(html,/data:image\/png;base64,/);
 assert.equal(changed.status,1);
 png('bay-2',b);
 capture();
 assert.throws(()=>review(revision,site,dir),/separate directory/);
 const other=scratch(t);
 review(revision,other,dir);
 assert.notEqual(before,readFileSync(join(other,'neutral.json'),'utf8'));
 assert.equal(JSON.parse(readFileSync(join(other,'report.json'))).exact,true);
 const extra=scratch(t),renders=scratch(t),combined=scratch(t);
 const frozen=(folder,name,geometry)=>{
   writeFileSync(join(folder,name+'.png'),readFileSync(join(dir,'bay-1.png')));
   writeFileSync(join(folder,'reference.json'),JSON.stringify({role:'bay',title:'Bay',geometry,sheets:{[name]:'Stern'},
     hashes:{[name]:digest(readFileSync(join(folder,name+'.png')))}}));
 };
 frozen(extra,'stern','unchanged');
 frozen(renders,'stern-1','changed');
 assert.throws(()=>review(revision,combined,dir,renders,extra),/frozen model/);
 frozen(renders,'stern-1','unchanged');
 assert.match(review(revision,combined,dir,renders,extra),/Stern/);
 assert.equal(JSON.parse(readFileSync(join(combined,'report.json'))).results.length,3);
 assert.deepEqual(JSON.parse(changed.stdout).results.map(r=>r.differentPixels),[0,1]);
});

test('shape overlay preserves model pixels and only paints missing and excess runs',async()=>{
 const {inspector}=await import('../scripts/play/reference-inspector.mjs');
 const row={reference:'source',render:'model',filename:'body-1.png',cell:[0,0,8,1],
  pixels:8,differentPixels:4,meanAbsoluteRGB:12,maxDelta:20,silhouette:{shared:3,missing:2,extra:2,iou:3/7}};
 const html=inspector('Fitting',{source:{width:8},model:{spans:[[[1,6],[3,8]]]}},{results:[row]});
 const script=new Script(html.split('<script>')[1].split('</script>')[0]);
 const ids={},fills=[];
 const context={fillRect(x,y,w){fills.push([this.fillStyle,x,y,w])}};
 const document={getElementById:id=>ids[id]??={style:{setProperty(){}},dataset:{},value:'1',
  selectedIndex:0,add(){},scrollTo(){},getContext:()=>context}};
 script.runInNewContext({location:{search:'?mode=outline',hash:'#body-1'},document,
  Option:class{},URLSearchParams,addEventListener(){}});
 assert.equal(ids.stage.dataset.mode,'outline');
 assert.deepEqual(fills,[['#ffb95c',1,0,2],['#5ce1ff',6,0,2]]);
 assert.match(ids.counts.textContent,/2 missing · 2 extra · 3 shared/);
 fills.length=0;
 ids.mode.value='shape';
 ids.mode.onchange();
 assert.equal(fills.length,4);
 assert.deepEqual(fills[2],['#69767e',3,0,3]);
});

test('mirror uses the projected face axis and never reflects a profile',async()=>{
 const {inspector}=await import('../scripts/play/reference-inspector.mjs');
 const row={reference:'source',render:'model',filename:'face-1.png',cell:[0,0,512,512],
  pixels:262144,differentPixels:12,meanAbsoluteRGB:2,maxDelta:8};
 const profile={...row,filename:'face-3.png',render:'side'};
 const images={source:{width:512},model:{url:'front',mirrorX:283.5},side:{url:'side'}};
 const html=inspector('Fitting',images,{results:[profile,row]});
 const script=new Script(html.split('<script>')[1].split('</script>')[0]);
 const ids={},vars={};
 const document={getElementById:id=>ids[id]??={style:{setProperty(k,v){vars[k]=v}},
  dataset:{},value:'1',selectedIndex:0,add(){},scrollTo(){}}};
 script.runInNewContext({location:{search:'?mode=mirror',hash:''},document,
  Option:class{},URLSearchParams,addEventListener(){}});
 assert.equal(ids.stage.dataset.mode,'mirror');
 assert.equal(ids.mirror.src,'front');
 assert.equal(ids.mirror.style.transformOrigin,'55.37109375% 50%');
 assert.equal(ids.mirrorHelp.hidden,false);
 ids.slider.value='75';ids.slider.oninput();
 assert.equal(vars['--mix'],.75);
 ids.view.selectedIndex=0;ids.view.onchange();
 assert.equal(ids.stage.dataset.mode,'split');
 assert.equal(ids.mirrorHelp.hidden,true);
 assert.equal(ids.render.src,'side');
});
