// Tabulate every retail lootable (minable) zone per system against the game's mining fields.
// Usage: node scripts/research/mining-census.mjs <folder of system charts> [--json <file>]
// Field files named by the charts are fetched once from the pinned commit into <folder>/fields.
import fs from 'node:fs';import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const dir=process.argv[2],jsonAt=process.argv.indexOf('--json'),jsonFile=jsonAt>0?process.argv[jsonAt+1]:null;
if(!dir){console.error('usage: mining-census.mjs <chart folder> [--json <file>]');process.exit(2)}
const base='https://raw.githubusercontent.com/Makeshift/freelancer_binis/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/';
const fieldDir=dir+'/fields';fs.mkdirSync(fieldDir,{recursive:true});
const listings={};
// The pinned tree mixes letter case, so resolve each file name against the folder listing.
function listing(folder){
 const cache=fieldDir+'/'+folder.replace(/\//g,'_')+'.listing.json';
 if(!fs.existsSync(cache)){
  const url='https://api.github.com/repos/Makeshift/freelancer_binis/contents/fl_release/DATA/'+folder+'?ref=777221c0be87d3db86fb5769ba5b0827ab975f82';
  execFileSync('curl',['-sSL','--fail','--max-time','60','-H','User-Agent: research-script','-o',cache,url],{stdio:['ignore','ignore','inherit']});
 }
 return listings[folder]??=JSON.parse(fs.readFileSync(cache,'utf8')).map(e=>e.name);
}
function fieldFile(rel){
 const parts=rel.replace(/\\/g,'/').split('/'),folder=parts.slice(0,-1).join('/').toUpperCase(),name=parts.at(-1);
 const local=fieldDir+'/'+name.toLowerCase();
 if(!fs.existsSync(local)){
  const real=listing(folder).find(n=>n.toLowerCase()===name.toLowerCase());
  if(!real)return null;
  execFileSync('curl',['-sSL','--fail','--max-time','60','-o',local,base+folder+'/'+real],{stdio:['ignore','ignore','inherit']});
 }
 return fs.readFileSync(local,'utf8').replace(/\r/g,'');
}
const sections=text=>text.split(/\n(?=\[)/).map(block=>{
 const head=(block.match(/^\[([^\]]+)\]/)||[])[1];if(!head)return null;
 const keys={};
 for(const line of block.split('\n').slice(1)){
  const m=line.replace(/;.*/,'').match(/^\s*([\w ]+?)\s*=\s*(.*?)\s*$/);if(m)(keys[m[1].toLowerCase()]??=[]).push(m[2]);
 }
 return {head:head.toLowerCase(),keys};
}).filter(Boolean);
const one=(s,k)=>s.keys[k]?.[0],nums=v=>v==null?null:v.split(',').map(n=>+n.trim());
const retail={};
for(const file of fs.readdirSync(dir).sort()){
 if(!/^(Li|Br|Ku|Rh|Iw|Bw|Ew|Hi)\d\d\.ini$/.test(file))continue;
 const nick=file.slice(0,4),chart=sections(fs.readFileSync(dir+'/'+file,'utf8').replace(/\r/g,''));
 const zones=Object.fromEntries(chart.filter(s=>s.head==='zone').map(s=>[one(s,'nickname').toLowerCase(),s]));
 const rows=[];
 for(const ref of chart.filter(s=>s.head==='asteroids'||s.head==='nebula')){
  const text=fieldFile(one(ref,'file'));
  if(text==null){rows.push({zone:one(ref,'zone'),missing:one(ref,'file')});continue}
  const field=sections(text),loot=field.find(s=>s.head==='lootablezone');
  if(!loot)continue;
  const zone=zones[one(ref,'zone').toLowerCase()],dyn=field.find(s=>s.head==='dynamicasteroids'),cube=field.find(s=>s.head==='field');
  rows.push({zone:one(ref,'zone'),kind:ref.head,file:one(ref,'file').replace(/\\/g,'/').split('/').at(-1),
   shape:zone&&one(zone,'shape'),size:zone&&nums(one(zone,'size')),pos:zone&&nums(one(zone,'pos')),rotate:zone&&nums(one(zone,'rotate'))||[0,0,0],
   commodity:one(loot,'dynamic_loot_commodity'),staticCommodity:one(loot,'asteroid_loot_commodity'),
   staticCount:nums(one(loot,'asteroid_loot_count')),dynamicCount:nums(one(loot,'dynamic_loot_count')),
   difficulty:+one(loot,'dynamic_loot_difficulty'),container:one(loot,'dynamic_loot_container'),
   dynamic:dyn&&{asteroid:one(dyn,'asteroid'),count:+one(dyn,'count'),placementRadius:+one(dyn,'placement_radius'),
    placementOffset:+one(dyn,'placement_offset'),maxVelocity:+one(dyn,'max_velocity'),maxAngularVelocity:+one(dyn,'max_angular_velocity')},
   cube:cube&&{size:+one(cube,'cube_size'),fill:+one(cube,'fill_dist'),empty:+one(cube,'empty_cube_frequency')},
   exclusions:field.filter(s=>s.head==='exclusion zones').flatMap(s=>s.keys.exclusion||[]).length});
 }
 retail[nick]=rows;
}
// Pair retail systems with game systems exactly as wreck-census.mjs recorded them.
const pairFile=dir+'/../wreck-table.json';
const pairs=fs.existsSync(pairFile)?Object.fromEntries(JSON.parse(fs.readFileSync(pairFile,'utf8')).map(r=>[r[0],[r[1],r[2]]])):{};
// The jump-link match cannot separate these four. Their gate and hole destinations and the owners of the
// platforms beside each base do: Iw01 has the only Rh02 hole, Iw05 has no Ku02 hole and Xenos platforms.
for(const [nick,name] of [['Iw01','Bering'],['Iw02','Hudson'],['Iw05','Kepler'],['Iw06','Galileo']])pairs[nick]??=[name,''];
const src=fs.readFileSync('tests/game.test.mjs','utf8');
const head=src.slice(src.indexOf('// Parse the shipped'),src.indexOf('const finite='));
const run=new Function('fs','vm',head+';return game')(fs,vm)();
const tabled=JSON.parse(run(`JSON.stringify(typeof miningCensus==='function'?miningCensus():{})`));
const fmt=v=>v==null?'-':Array.isArray(v)?v.join(','):String(v);
let total=0,matched=0,frontier=0,frontierMatched=0;
for(const [nick,rows] of Object.entries(retail)){
 const [internal,listed]=pairs[nick]||['?','?'],game=tabled[internal]||[],shown=listed||run('DisplayNames.text('+JSON.stringify(internal)+')');
 console.log('\n'+nick+' = '+internal+' ('+shown+'): retail lootable zones '+rows.length+', game mining fields '+game.length);
 for(const r of rows){
  if(r.missing){console.log('  '+r.zone+' FIELD FILE MISSING '+r.missing);continue}
  total++;
  const g=game.find(f=>f.retail===r.zone.toLowerCase()),outer=/^(Bw|Ew|Hi|Iw)/.test(nick);if(g)matched++;
  if(outer){frontier++;if(g)frontierMatched++}
  console.log('  '+[r.zone,r.shape,'size '+fmt(r.size),'pos '+fmt(r.pos),'rot '+fmt(r.rotate),r.commodity,'static '+fmt(r.staticCount),'dynamic '+fmt(r.dynamicCount),'difficulty '+r.difficulty,
   'mobile '+(r.dynamic?r.dynamic.count+' within '+r.dynamic.placementRadius+' m at '+r.dynamic.maxVelocity+' m/s':'none'),r.file].join(' | '));
  console.log('    game: '+(g?.by?g.name+' | implemented in '+g.by+', not re-tabled':g?[g.name,'size '+fmt(g.size),'pos '+fmt(g.pos),'rot '+fmt(g.angle),g.good,'static '+fmt(g.staticCount),'dynamic '+fmt(g.count),'difficulty '+g.difficulty,'mobile '+g.mobile,g.anchor?'carried by '+g.anchor[0]+' at retail '+g.anchor[1]:'retail frame'].join(' | '):'none tabled'));
 }
 for(const g of game)if(!rows.some(r=>r.zone&&r.zone.toLowerCase()===g.retail))console.log('  (game only) '+g.name+' '+g.good);
}
console.log('\ntotals: retail lootable zones '+total+', paired in game '+matched+'; frontier (Bw, Ew, Hi, Iw) '+frontier+', paired '+frontierMatched);
if(jsonFile)fs.writeFileSync(jsonFile,JSON.stringify({retail,pairs},null,1));
