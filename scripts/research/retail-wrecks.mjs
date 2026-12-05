// Tabulate retail wreck objects and lootable fields per system from the pinned data.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir=process.argv[2],base='https://raw.githubusercontent.com/Makeshift/freelancer_binis/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/';
const get=(rel,file)=>{const path=dir+'/'+file;if(!fs.existsSync(path))execFileSync('curl',['-sSL','--fail','-o',path,base+rel]);return fs.readFileSync(path,'utf8').replace(/\r/g,'')};
const universe=get('universe.ini','universe.ini');
const rows=[];
for(const block of universe.split(/\n(?=\[)/)){
 if(!/^\[system\]/i.test(block))continue;
 const nick=(block.match(/^nickname\s*=\s*(\S+)/mi)||[])[1],file=(block.match(/^file\s*=\s*(\S+)/mi)||[])[1];
 if(!nick||!file)continue;
 const parts=file.replace(/\\/g,'/').split('/'),rel=parts.slice(0,-1).join('/').toUpperCase()+'/'+parts.at(-1).toLowerCase();let text;try{text=get(rel,nick+'.ini')}catch{rows.push(nick+' (missing)');continue}
 const objects=text.split(/\n(?=\[)/).filter(b=>/^\[object\]/i.test(b));
 const wrecks=objects.filter(b=>/^archetype\s*=\s*suprise_/mi.test(b)).map(b=>(b.match(/^nickname\s*=\s*(\S+)/mi)||[])[1]);
 const lootable=(text.match(/^pop_type\s*=.*\blootable_field/gmi)||[]).length;
 const jumps=[...new Set(objects.map(b=>(b.match(/^goto\s*=\s*(\w+)/mi)||[])[1]).filter(Boolean))];
 rows.push(nick+' wrecks '+wrecks.length+' lootable '+lootable+' -> '+jumps.join(','));
}
console.log(rows.join('\n'));
