// Tabulate the retail fixed weapon platforms of every system: position, heading, owner, hull and guns.
// Usage: node scripts/research/platform-census.mjs <chart folder> <data folder> [--json <file>] [pattern]
// <data folder> holds SOLAR_solararch.ini, SOLAR_loadouts.ini and EQUIPMENT_weapon_equip.ini from the pinned commit.
import fs from 'node:fs';
const [dir,data]=process.argv.slice(2),jsonAt=process.argv.indexOf('--json'),jsonFile=jsonAt>0?process.argv[jsonAt+1]:null;
const pattern=new RegExp((jsonAt>0?process.argv[jsonAt+2]:process.argv[4])||'^(Bw|Ew|Hi|Iw)','i');
if(!dir||!data){console.error('usage: platform-census.mjs <chart folder> <data folder> [--json <file>] [pattern]');process.exit(2)}
const read=file=>fs.readFileSync(file,'utf8').replace(/\r/g,'');
const sections=text=>text.split(/\n(?=\[)/).map(block=>{
 const head=(block.match(/^\[([^\]]+)\]/)||[])[1];if(!head)return null;
 const keys={};
 for(const line of block.split('\n').slice(1)){
  const m=line.replace(/;.*/,'').match(/^\s*([\w ]+?)\s*=\s*(.*?)\s*$/);if(m)(keys[m[1].toLowerCase()]??=[]).push(m[2]);
 }
 return {head:head.toLowerCase(),keys};
}).filter(Boolean);
const one=(s,k)=>s?.keys[k]?.[0],nums=v=>v==null?null:v.split(',').map(n=>+n.trim());
const by=(list,head)=>Object.fromEntries(list.filter(s=>s.head===head&&one(s,'nickname')).map(s=>[one(s,'nickname').toLowerCase(),s]));
const arch=by(sections(read(data+'/SOLAR_solararch.ini')),'solar'),loadouts=by(sections(read(data+'/SOLAR_loadouts.ini')),'loadout');
const equip=sections(read(data+'/EQUIPMENT_weapon_equip.ini')),guns=by(equip,'gun'),rounds=by(equip,'munition');
const out={};
for(const file of fs.readdirSync(dir).sort()){
 if(!/^[A-Z][a-z]\d\d\.ini$/.test(file)||!pattern.test(file))continue;
 const nick=file.slice(0,4),rows=[];
 for(const o of sections(read(dir+'/'+file)).filter(s=>s.head==='object')){
  const a=(one(o,'archetype')||'').toLowerCase(),solar=arch[a];
  if(!solar||!/platform/.test(one(solar,'type')||'')&&!/wplatform/.test(a))continue;
  const fit=loadouts[(one(o,'loadout')||'').toLowerCase()];
  const fitted=(fit?.keys.equip||[]).map(e=>e.split(',').map(t=>t.trim())).filter(([n])=>guns[n.toLowerCase()]).map(([n,hp])=>{
   const g=guns[n.toLowerCase()],r=rounds[(one(g,'projectile_archetype')||'').toLowerCase()];
   return {gun:n,hardpoint:hp,refire:+one(g,'refire_delay'),muzzle:+one(g,'muzzle_velocity'),hull:+one(r,'hull_damage'),energy:+one(r,'energy_damage'),lifetime:+one(r,'lifetime'),power:+one(g,'power_usage')};
  });
  rows.push({nickname:one(o,'nickname'),archetype:a,type:one(solar,'type'),pos:nums(one(o,'pos')),rotate:nums(one(o,'rotate'))||[0,0,0],
   reputation:one(o,'reputation'),loadout:one(o,'loadout'),hit:+one(solar,'hit_pts'),difficulty:+one(o,'difficulty_level'),pilot:one(o,'pilot'),behavior:one(o,'behavior'),guns:fitted});
 }
 // Patrol and trade paths: one label per route, with the factions and encounters its cylinders name.
 const paths={};
 for(const z of sections(read(dir+'/'+file)).filter(s=>s.head==='zone'&&one(s,'path_label'))){
  const label=one(z,'path_label').split(',')[0].trim(),path=paths[label]??={cylinders:0,factions:new Set(),encounters:new Set()};
  path.cylinders++;
  for(const f of z.keys.faction||[])path.factions.add(f.split(',')[0].trim());
  for(const e of z.keys.encounter||[])path.encounters.add(e.split(',')[0].trim());
 }
 const combat=Object.entries(paths).filter(([,q])=>[...q.encounters].some(e=>!/^tradep_/.test(e)));
 out[nick]=rows;
 console.log('\n'+nick+': '+rows.length+' weapon platforms, '+Object.keys(paths).length+' path labels ('+combat.length+' with a combat encounter): '+
  Object.entries(paths).map(([label,q])=>label+'×'+q.cylinders).join(' '));
 for(const r of rows)console.log('  '+[r.nickname,r.archetype,'pos '+r.pos,'rot '+r.rotate,r.reputation,'hit_pts '+r.hit,'level '+r.difficulty,r.loadout,
  r.guns.map(g=>g.gun+' ('+g.hull+'/'+g.energy+' dmg, '+g.refire+' s, '+g.muzzle+' m/s, '+g.lifetime+' s)').join(' + ')||'no guns'].join(' | '));
}
if(jsonFile)fs.writeFileSync(jsonFile,JSON.stringify(out,null,1));
