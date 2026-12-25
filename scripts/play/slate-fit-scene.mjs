import {bayLight} from './slate-fit-radiance.mjs';
import {slateCast} from './slate-fit-surface.mjs';
import {slateStage} from './slate-fit-stage.mjs';
import {guide,landmarks,tune,revisedLens} from './slate-fit-marks.mjs';
import {deckReceiver} from './slate-fit-light.mjs';

export function slateStudy(dir,{width,height,draw=true,angle}={}){
 const cast=slateCast(dir),calibration=slateStage({draw:false,modifier:cast});
 const first=calibration.render(guide.at),lookAt=calibration.run('lookAt');
 const params=tune(first.cam,landmarks(first,cast.fits),lookAt);
 let eye;
 const camera=cam=>{
  const lens=angle?angle(lookAt,cam):revisedLens(cam,params,lookAt);
  eye=lens.eye;Object.assign(cam,lens);
 };
 const stage=slateStage({width,height,draw,modifier:{...cast,camera}});
 if(draw)cast.lighting.receiver=base=>deckReceiver(base,eye,stage.run);
 return {fits:cast.fits,params,triangles:cast.triangles,render:t=>draw?bayLight(stage.render(t)):stage.render(t)};
}
