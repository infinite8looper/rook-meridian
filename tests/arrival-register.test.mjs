import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Juneau keeps the freight count and the new arrival on separate facing pages',()=>{
 const run=game(),words=[],strokes=[],grain=new Uint8ClampedArray(8192).fill(191);
 let line;
 const ctx=new Proxy({
  createLinearGradient(){return {addColorStop(){}}},
  fillText(text,x,y){words.push([text,x,y])},
  beginPath(){line=[]},
  moveTo(x,y){line.push([x,y])},
  bezierCurveTo(...points){line.push(points.slice(-2))},
  stroke(){if(line.length>1&&!strokes.includes(line))strokes.push(line)},
  getImageData(){return {data:grain}}
 },{get:(obj,key)=>obj[key]??(()=>{})});
 run.context.document.createElement=()=>({getContext(){return ctx}});
 const sheet=run("Art.image('paper/arrival-register')");
 assert.equal(sheet,run("Art.image('paper/arrival-register')"));
 assert.ok(sheet.width>=2480&&sheet.height>=1440);
 assert.ok(new Set(grain).size>10);
 const cell=(s,x,y)=>words.some(([word,u,v])=>s===word&&u>=x&&v===y);
 assert.ok(cell('FREIGHT REGISTER',0,170)&&cell('SECOND REGISTER',620,170));
 assert.ok(cell('Passengers (manifest)',0,262+6*33.66)&&cell('618',466,262+6*33.66));
 assert.ok(cell('Quill, J.',761,262+8*33.66));
 assert.equal(words.filter(([s])=>s==='REOPENED').length,1);
 // 619 and Baby are pen paths, neither a font substitution nor a HUD label.
 assert.ok(!words.some(([s])=>/Baby|619/.test(s)));
 const digits=strokes.filter(path=>path[0][0]<761);
 const label=strokes.filter(path=>path[0][0]>761);
 assert.equal(digits.length,3);
 assert.ok(digits.flat().every(([x,y])=>x>665&&x<761&&y>542&&y<596));
 assert.ok(label.length>=4&&label.flat().every(([x,y])=>x>761&&x<1042&&y>=542&&y<=596));
});

test('the open volume has a curved ink surface and its own binding in both renderers',()=>{
 const run=game();
 run(`const book=Landmarks.arrivalRegister('paper');`);
 assert.equal(run("Landmarks.arrivalRegister('paper')===book"),true);
 assert.equal(run('book.surfaceAtlas'),'paper/arrival-register');
 assert.equal(run('book.p.length/3*2===book.uv.length'),true);
 assert.ok(run('book.n.every((x,i)=>i%3!==1||x>0)'));
 assert.ok(run(`book.uv.every((u,i)=>u>0&&u<1&&(
  i%2===0?Math.abs((u-.5)*12.4-book.p[i/2*3])<.12:
  Math.abs((.5-u)*7.14-book.p[(i-1)/2*3+2])<.42))`));
 assert.ok(run(`book.p.some((x,i)=>i%3===0&&Math.abs(x)<.05&&book.p[i+1]<.32)`));
 for(const gl of [false,true]){
  const parts=[];
  run.context.cameraSpy={gl,glow(){},mesh(key,build,...args){
   const shape=build();
   assert.ok(shape.p.length>0&&shape.p.every(Number.isFinite));
   parts.push([key,args.at(-1)[1]]);
  }};
  run('drawArrivalRegister(cameraSpy,0)');
  assert.deepEqual(parts.map(pair=>pair[0]),['desk','binding','paper','thread','fittings'].map(s=>'arrival-register-'+s));
  assert.ok(parts.every(([,y],i)=>!i||parts[i-1][1]<y));
 }
});
