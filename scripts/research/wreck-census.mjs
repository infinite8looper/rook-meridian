// Match retail system nicknames to game systems by jump-graph structure, then tabulate wrecks.
import fs from 'node:fs';import vm from 'node:vm';
const dir=process.argv[2];
const src=fs.readFileSync('tests/game.test.mjs','utf8');
const head=src.slice(src.indexOf('// Parse the shipped'),src.indexOf('const finite='));
const game=new Function('fs','vm',head+';return game')(fs,vm);const run=game();
const g=JSON.parse(run(`JSON.stringify(Object.fromEntries(U.systems.map(s=>[s.name,{links:[...new Set(s.links)],shown:DisplayNames.text(s.name),surveyed:(frontierSurveys[s.name]||[]).length,flown:(()=>{p=newPilot('free');p.system=s.name;p.port=s.base;spawnLocal();return world.filter(e=>e.kind==='wreck').length})()}])))`));
const retail={};
for(const file of fs.readdirSync(dir)){
 if(!/^(Li|Br|Ku|Rh|Iw|Bw|Ew|Hi)\d\d\.ini$/.test(file))continue;
 const nick=file.slice(0,4),text=fs.readFileSync(dir+'/'+file,'utf8').replace(/\r/g,'');
 const objects=text.split(/\n(?=\[)/).filter(b=>/^\[object\]/i.test(b));
 const links=[...new Set(objects.map(b=>(b.match(/^goto\s*=\s*(\w+)/mi)||[])[1]).filter(n=>n&&n!==nick&&/^(Li|Br|Ku|Rh|Iw|Bw|Ew|Hi)\d\d$/.test(n)))];
 const wrecks=objects.filter(b=>/^archetype\s*=\s*suprise_/mi.test(b)).length;
 const fields=(text.match(/^pop_type\s*=.*\blootable_field/gmi)||[]).length;
 retail[nick]={links,wrecks,fields};
}
// Seeds confirmed from the BW04 chart's own zone names (to_Rh03 Stuttgart gate, Rh05 Dresden, Ew03 Omega-41, Bw02 Omega-5, Bw03 Omega-7).
const map={Bw04:'Omega-11',Rh03:'Stuttgart',Rh05:'Dresden',Ew03:'Omega-41',Bw02:'Omega-5',Bw03:'Omega-7'};
// Two pairs of independent systems have identical links. Their bases settle them: the chart cell of each
// retail base (34,000 / NavMapScale metres per cell) against the cell in the game's base survey.
// Iw01 has a freeport at F5 and a rock base at C5 (game Bering: F4, C5). Iw02 has rock bases at F3 and F5
// (game Hudson: E3, E5). Iw05 has a freeport at D4 and a base at B6 (game Kepler: D4, B6). Iw06 has bases
// at B3 and C6 (game Galileo: B2, C6).
Object.assign(map,{Iw01:'Bering',Iw02:'Hudson',Iw05:'Kepler',Iw06:'Galileo'});
for(let changed=true;changed;){
 changed=false;
 for(const [nick,info] of Object.entries(retail)){
  if(!map[nick])continue;
  const gameLinks=g[map[nick]]?.links||[],taken=new Set(Object.values(map));
  const openRetail=info.links.filter(n=>!map[n]),openGame=gameLinks.filter(n=>!taken.has(n));
  if(openRetail.length===1&&openGame.length===1){map[openRetail[0]]=openGame[0];changed=true;continue}
  // Disambiguate by degree and by already-mapped neighbours.
  for(const r of openRetail){
   const fits=openGame.filter(name=>{const gl=g[name].links;return gl.length===retail[r].links.length&&retail[r].links.every(n=>!map[n]||gl.includes(map[n]))});
   if(fits.length===1&&!openRetail.some(o=>o!==r&&retail[o].links.length===retail[r].links.length&&retail[o].links.filter(n=>map[n]).every(n=>g[fits[0]].links.includes(map[n]))&&retail[r].links.filter(n=>map[n]).join()===retail[o].links.filter(n=>map[n]).join())){map[r]=fits[0];changed=true}
  }
 }
}
const bad=Object.entries(map).filter(([nick,name])=>{const a=retail[nick].links.map(n=>map[n]).filter(Boolean).sort().join(),b=g[name].links.filter(n=>Object.values(map).includes(n)).sort().join();return a!==b});
console.log('mapped',Object.keys(map).length,'of',Object.keys(retail).length,'inconsistent',bad.map(b=>b.join('=')).join(' ')||'none');
console.log('unmapped retail',Object.keys(retail).filter(n=>!map[n]).join(' '),'| unmapped game',Object.keys(g).filter(n=>!Object.values(map).includes(n)).join(', '));
// Columns: retail chart, game system, shown name, retail wrecks, tabled survey rows, wrecks in flight for a new free pilot, lootable fields.
const rows=Object.entries(map).sort().map(([nick,name])=>[nick,name,g[name].shown,retail[nick].wrecks,g[name].surveyed,g[name].flown,retail[nick].fields]);
fs.writeFileSync(dir+'/../wreck-table.json',JSON.stringify(rows));
for(const r of rows)console.log(r.join(' | '));
console.log('totals',rows.reduce((s,r)=>s+r[3],0),rows.reduce((s,r)=>s+r[4],0),rows.reduce((s,r)=>s+r[5],0));
