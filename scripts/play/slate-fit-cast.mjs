import {join} from 'node:path';
import {loadGuardStanding} from './guard-standing-audit.mjs';
import {guardStandingFinish} from './guard-standing-finish.mjs';
import {loadStanding} from './port-watch-standing-audit.mjs';
import {watchStandingFinish} from './port-watch-standing.mjs';
import {readStanding} from './medic-standing-render.mjs';
import {standingHelpers,medicDisplay,finishMedicStanding} from './medic-standing-material.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
export function wardrobe(root,role){
 const site=join(root,role+'-standing-08');
 const data=({medic:readStanding,guard:loadGuardStanding,'port-watch':loadStanding})[role](site);
 const finish=role==='guard'?guardStandingFinish:role==='port-watch'?watchStandingFinish:
  Function("'use strict';\n"+[...standingHelpers,finishMedicStanding].join('\n')+'\nreturn finishMedicStanding;')();
 const display=data.display||medicDisplay(data.model);
 const surfaces=display(()=>true,()=>[1,1],2,2);
 return {...data,sheets:data.sheets||readShirtArt(site,['face','rear','body']),surfaces,finish};
}
