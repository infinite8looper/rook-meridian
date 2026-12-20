// Two early comparisons have no head-on dressed portrait. Render them from
// their immutable geometry before opening the desk. Never change a pin board.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {serveLayers} from './serve-layers.mjs';
import {digest} from './reference-set.mjs';
import {image} from './cast-portrait-audit.mjs';
import {reviewRenderer} from './score-layers.mjs';
import {readStanding,standingShots} from './senet-standing-audit.mjs';

const art=fileURLToPath(new URL('../../docs/art-reference/hearth/',import.meta.url));
export function dressedFront(row,site){
 const {id,revision,study}=row;
 if(!((id==='rook'&&revision===17)||(id==='senet'&&revision===7)))return;
 if(serveLayers(site).study!==study)throw Error('Unexpected study for '+id);
 const reference=join(art,id+'-01');
 for(const sheet of ['face.png','rear.png','body.png']){
  if(digest(readFileSync(join(site,sheet)))!==digest(readFileSync(join(reference,sheet))))
   throw Error('Unexpected '+sheet+' for '+id);
 }
 const name='face-1';
 const data=id==='rook'?reviewRenderer(reference,site):readStanding(site);
 const view=data.views[name],{width,height}=view;
 const pixels=id==='rook'?data.render(view):standingShots(data)(name,[0,0,width,height]).render(2).pixels;
 return Buffer.from(image(pixels,width,height,'Dressed front').split('base64,')[1].split('"')[0],'base64');
}
