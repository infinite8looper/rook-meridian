# Hearth motor pool handover bench

The reference is `assets/art/hearth-handover.webp` at 1672 × 941. In the earlier handover shot the large case was on the right, the parts were on the left and both work lights fell outside the frame. The fitted bench puts the case, striped rag and open bearing on Rook’s side. The mug, tray, inspection lamp, sockets, plugs and coupler are on the other end.

## Registration

`buildHearthBench` in `src/hearth-bench.js` returns a single cached triangle mesh for `Landmarks.hearthMotorPool().bench`. Place it at `motorPoolOrigin` with unit scale and the existing mode 17 metal material. All dimensions in the factory use metres relative to [90, 0, 0]. The two `hearthBenchLamps` entries use **world** space and register both the luminous glass in the mesh and the work lights in `motorPoolParty`. The small battery torch has a luminous window and no extra scene light. The tag, loop and moving contact tint are separate draws.

The bench camera looks from [95.34, 1.45, 3.48] to [93.53, 1.26, 3.16] with 0.82 radians of vertical field of view. At native resolution, focal length in pixels is `f = 470.5 / tan(0.41)`. For a painted point (u, v), the corresponding ray is `forward + right*(u-836)/f + up*(470.5-v)/f`. Intersect this ray with the existing top at y = 0.9785 for feet and contact points. For the hanging lamps, fix x at 93.76 on the far rail and solve for y and z. Depth and object thickness remain estimates from one painting.

| Feature | Painting, approximate px | Fitted projection, px | Local anchor (x, y, z), m |
| --- | --- | --- | --- |
| Left lamp | 181, 59 | 181, 59 | 3.76, 1.927, 2.137 |
| Right lamp | 1582, 124 | 1582, 124 | 3.76, 1.751, 4.178 |
| Cup rim centre | 1340, 647 | 1344, 647 | 4.019, 1.115, 3.849 |
| Cup foot centre | 1340, 760 | 1338, 760 | 4.019, 0.9785, 3.849 |
| Bearing top centre | 340, 775 | 358, 765 | 4.301, 1.0065, 2.764 |
| Tray back left lip | 1377, 737 | 1377, 724 | 4.13, 1.06, 3.855 |
| Battery torch glass | 1611, 605 | 1604, 606 | 4.21, 1.214, 4.027 |

The case is turned 0.61 radians at x 4.274, z 2.331. Its lid reaches about column 222 against about 193 in the painting. The additional width keeps the rolled rim, catch and corner bead readable. Paint loss, cup pitting and broken reflections are deterministic. The dark steel top carries the existing motor pool atlas grain on the software path. Its warm streaks and broad local darkening are fixed to the surface. They do not model moving specular reflections or finger shadows.

The 0.83 × 2.88 m top retains its footprint, support centres and existing grip height. The [new cast](MOTOR-CAST.md) uses fitted limb lengths and the original 0.39 m tag travel. The projected tag centre and the arms therefore do not match the painted gesture. The left side of the cloth and the visible half of the bearing are estimates. The painting also shows a distant figure on the right catwalk near (1408, 132) and figures at floor level near (1445, 310) and (1507, 305). Their identities are unresolved. Keep them for a separate background cast review.

## Through the workshop

Compare **Berth** with the transfer shots. The motor pool deck starts at world x 79.405 m. The apron used to end at 69.8 m with the city visible through the gap. A continuous bed, jointed paving, tow markings and a threshold grille connect them. The two central workshop benches now sit behind the jambs. The lane test samples floor support including the slab joints and checks for obstructions between the doors out to ±4 m. A moving tow with deployed equipment still needs a separate clearance study.

## Checks

Run from the checkout root with Node 22.

```sh
node --test tests/hearth-bench.test.mjs
node --test --test-name-pattern='motor pool' tests/game-hearth-convoy.test.mjs
```

The bench suite checks finite buffers, winding, upward worktop area (2.3904 m²), 481 vertical probes in the tag corridor, lamp registration and details such as the recess in the cup and the open bearing. It compares each of the four hand meshes over ten moments from 0 to 4 seconds against every static bench triangle using conservative bounding boxes. This checks the sampled hand poses against fixed props. Finger contact with the moving tag is a separate animation problem. The mesh has 24,096 triangles, including close-view hardware. Frame rate on target devices remains unmeasured.

### Render the comparison

The [object desk](WAYLARK-FIT.md) includes the base sky and the apron. The following narrower diagnostic uses the shipped scene transforms and software rasterizer with local Node, FFmpeg and FFprobe. It sets up a fresh pilot in memory and writes only to a temporary directory. It excludes the distant sky, western scenery, HUD and the browser’s mip chain. Transparent areas can look black. It does not validate the WebGL shader or mobile performance. Inspect the images alongside the reference, then inspect the actual handover in the game.

```sh
node --input-type=module <<'JS'
import {game} from './scripts/game-vm.mjs';
import {studyAssets} from './scripts/play/hearth-study-assets.mjs';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const dest=mkdtempSync(join(tmpdir(),'hearth-bench-'));
console.log(dest);
const {decode}=studyAssets(dest,{fromSource:true}),cache=new Map();
const run=game(),cast=run('motorCast');
for(const role of Object.keys(cast.revisions))cast.install(role,readFileSync(cast.path(role)));
const frame=run(`texture=>{
 p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
 p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length};
 const width=1672,height=941,proto=SpaceRenderer.prototype;
 Object.assign(renderer,{canvas:{width,height},mesh:proto.mesh,
  project:proto.project,prepareMesh:proto.prepareMesh,begin(cam){
   this.cam=cam;const lens=Math.tan(cam.fov/2);
   this.lens=[lens*width/height,lens];this.faces=[];
  }});
 const joints=new WeakMap(),blocks=new WeakMap();
 return (mode,age)=>{
  p.recruitment.bayView=mode;
  const room=motorPoolParty(p.recruitment,{clock:6,age});
  Art.image=()=>null;
  renderHearthArrival(hearthArrivalEnd,room);
  Art.image=name=>name;
  const f=height/(2*renderer.lens[1]);
  const r=Object.assign(Object.create(DeckRaster.prototype),{
   width,height,sx:f,sy:f,workLights:!!renderer.cam.workLamps,
   frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
   joints,blocks,texture,vertices:Array.from({length:3},()=>new Float64Array(9))
  });
  for(const draw of renderer.faces.sort((a,b)=>a.proj.z-b.proj.z)){
   if(draw.obj&&draw.pos[0]>74)r.mesh(draw,renderer.cam);
  }
  return r.frame.data;
 };
}`)(path=>{
 if(!path?.startsWith('art/'))return null;
 if(!cache.has(path))cache.set(path,decode(path));
 return cache.get(path);
});
for(const age of [1.97,3.55,0])for(const mode of ['bench','tag']){
 const pixels=frame(mode,age);
 execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba',
  '-video_size','1672x941','-i','pipe:0','-frames:v','1',join(dest,mode+'-'+age+'.png')],
  {input:Buffer.from(pixels.buffer)});
}
JS
```
