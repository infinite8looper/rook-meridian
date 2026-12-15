import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('first orbit uses the same named spherical terrain and weather as the final bake',()=>{
 const {run}=game();
 const result=run(`(()=>{
  globalThis.ImageData=class{constructor(data){this.data=data}};
  orbitalTile=(width,height)=>{
   const tile={width,height,layers:[]};
   tile.getContext=()=>({putImageData(image){tile.pixels=image.data},drawImage(image,x,y){tile.layers.push([image,y])}});
   return tile;
  };
  for(const kind of ['terran','ocean','volcanic','ice','desert','gas','jade','iceGas','cobalt','amethyst','greyhaven','crater','redMoon','blueMoon']){
   const path=planetSurfacePath({name:'Test world',texture:kind},'Test system'),weather=orbitalMaterials[path][2];
   const pair=firstOrbitalImage(path+'/layers/first');
   if(pair.height!==64||pair.layers.length!==(weather?2:1))return kind+' layers';
   for(const [tile,y] of pair.layers){
    const spec=worldMaps.get(y?weather:path),full=worldAtlasPainter(spec.identity,kind,!!y,192,96);
    // An odd multiple preserves texel centers on both latitude and longitude.
    for(const row of [0,8,16,24,31]){
     const fullRow=row===0?0:row===31?95:3*row+1;full.row(fullRow);
     for(let x=0;x<64;x+=7){
      const a=(row*64+x)*4,b=(fullRow*192+3*x+1)*4;
      for(let k=0;k<4;k++)if(tile.pixels[a+k]!==full.pixels[b+k])return kind+' sample '+[y,row,x,k];
     }
    }
    if(firstOrbitalImage((y?weather:path)+'/first')!==tile)return kind+' cache';
   }
  }
  const sample=system=>firstOrbitalImage(planetSurfacePath({name:'East',texture:'terran'},system)+'/first').pixels;
  const one=sample('West'),two=sample('North');
  return one.some((v,i)=>Math.abs(v-two[i])>16)&&firstOrbitalImages.size<=12;
 })()`);
 assert.equal(result,true);
});

test('the preliminary cache cannot evict a full-resolution map or its live orbital weather',()=>{
 const {run}=game();
 const result=run(`(()=>{
  const m=new Map(),full='art/worlds/final/terrain';activeWorldArt.add(full);m.set(full,1);
  for(let i=0;i<30;i++){const k='art/worlds/test'+i+'/first';trimOrbitalCache(m,k);m.set(k,i)}
  return [m.has(full),m.size,m.has('art/worlds/test29/first'),m.has('art/worlds/test0/first')];
 })()`);
 assert.deepEqual([...result],[true,13,true,false]);
});

test('the ordinary sun illuminates Canvas geography and leaves the night side at its material floor',()=>{
 const {run}=game();
 const values=run(`(()=>{
  const center=[0,0,0],eye=[0,0,-100],texture=planetSurfacePath({name:'Airless',texture:'crater'},'Test system');
  let measured;
  const tile={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData(image){measured=image.data[4*(12*96+12)]}})};
  const r={canvas:{width:96,height:96},lens:[.5,.5],cam:lookAt(eye,center),orbitalLightTile:tile,ctx:{save(){},drawImage(){},restore(){}}};
  return [[0,0,-200],[0,0,200]].map(pos=>{
   r.stellar={pos};paintOrbitalLightMap(r,{pos:center,texture,scale:[40,40,40]},[0,0,96,96]);
   return measured;
  });
 })()`);
 assert.deepEqual([...values],[255,28]);
});

test('a distant rear view keeps the named map and cloud layer without making mirrored close-up tiles',()=>{
 const {run}=game();
 run(`
  const paints=[],r={ctx:{save(){},restore(){}},canvas:{width:300,height:240},cam:{eye:[0,0,0]},project:()=>({z:-1,x:0,y:0})};
  Art.opacity=()=>1;
  orbitalPaint=(renderer,path,mirror)=>{paints.push([path,mirror]);return {}};
  orbitalRidgePaint=()=>[];
  function surface(kind,range){
   paints.length=0;
   const texture=planetSurfacePath({name:'Lookout',texture:kind},'Test'),mat=orbitalMaterials[texture];
   drawCanvasPlanetSurface(r,{texture,pos:[0,0,range],scale:[100,100,100],basis:V.basis(0,0,0)});
   return [paints.some(([path])=>path===texture),paints.some(([path])=>path===mat[2]),paints.filter(([,mirror])=>mirror).length].join();
  }
 `);
 for(const kind of ['ice','terran']){
  assert.equal(run(`surface('${kind}',265)`),'true,true,0');
  assert.equal(run(`surface('${kind}',250)`),'true,true,'+(kind==='ice'?1:2));
 }
});
