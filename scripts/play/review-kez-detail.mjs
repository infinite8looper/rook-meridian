// Derive a fresh study from the exact 03 archive. Keep its cameras,
// joint file, crown, stamps, crops and controls intact on the old page.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {obj} from './tailor-shell.mjs';
import {serveLayers} from './serve-layers.mjs';
import {kezExpression,kezBristle} from './kez-expression.mjs';
import {kezDetail,kezGaze,kezPolish} from './kez-detail.mjs';

export const detailHelpers=[kezDetail,kezGaze,kezPolish];

export function frozenKez03(site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-portrait-03.json',import.meta.url)));
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {server,study}=serveLayers(site);
 server.close();
 if(proof.page!==digest(page)||proof.study!==study||
    proof.comparison!==digest(readFileSync(join(site,'check.html'))))throw Error('Expected the frozen Kez 03 archive');
 return page;
}
export function exportKez04(site,out){
 if(existsSync(out))throw Error('Use a fresh folder for Kez 04');
 const page=frozenKez03(site);
 const data=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 data.model=kezBristle(kezExpression(data.model));
 const html=page.replace('Kez · Portrait 03','Kez · Portrait 04')
  .replace('data-flags="9"','data-flags="10"')
  .replace("'trace','marks','edge','skin'];","'trace','marks','edge','skin','fine'];")
  .replace('=>kezFinish(...args','=>kezPolish(...args')
  .replace(/const \{model,views,detections,joints\}=.+;\n/,()=>detailHelpers.join('\n')+
   '\nconst {model,views,detections,joints}='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
 if(!html.includes('Portrait 04')||!html.includes("'skin','fine'];")||
    !html.includes('=>kezPolish(')||!html.includes('function kezDetail('))throw Error('Kez 03 viewer changed');
 mkdirSync(out);
 for(const name of ['face.png','body.png','rear.png','wardrobe.obj','joints.json'])copyFileSync(join(site,name),join(out,name));
 writeFileSync(join(out,'index.html'),html);
 for(const [name,layer] of [['body','base'],['hair','hair']]){
  const meshes=data.model.filter(m=>m.layer===layer);
  writeFileSync(join(out,name+'.obj'),obj({meshes,guides:[]},4));
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,out]=process.argv.slice(2);
 if(!out)throw Error('Expected KEZ_03 NEW_DIRECTORY');
 exportKez04(site,out);
}
