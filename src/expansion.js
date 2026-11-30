/* Meridian-specific variants. Append-only indices preserve existing pilot saves. */
(()=>{
 const U=Universe;
 const variants=[
  [0,{name:'Waylark Surveyor',registry:'Waylark Surveyor',hull:145,shield:110,cargo:35,speed:102,turn:1.6,price:9800,weaponClass:3,mounts:3,livery:'#53b5b0',role:'Scout',maker:'Meridian Works'}],
  [7,{name:'Broadback Pathfinder',registry:'Broadback Pathfinder',hull:420,shield:210,cargo:110,speed:78,turn:.85,price:34000,weaponClass:5,mounts:4,livery:'#bc8d48',role:'Freighter',maker:'Meridian Works'}],
  [6,{name:'Breakwater Siege',registry:'Breakwater Siege',hull:570,shield:250,cargo:35,speed:85,turn:1.05,price:56000,weaponClass:7,mounts:5,livery:'#994b45',role:'Heavy Fighter',maker:'Meridian Works'}]
 ];
 for(const [base,stats] of variants)U.ships.push({...U.ships[base],...stats,expansion:true});
 const weapons=[
  {name:'Signal Needle',registry:'Signal Needle',kind:'pulse',tier:2,damage:8,shieldDamage:38,energy:5,rate:5,price:2100,color:'#62f8d3',projectileSpeed:820,range:850},
  {name:'Cinder Mortar',registry:'Cinder Mortar',kind:'plasma',tier:4,damage:87,shieldDamage:45,energy:24,rate:1.1,price:6200,color:'#ff9b65',projectileSpeed:420,range:1150},
  {name:'Longwatch Lance',registry:'Longwatch Lance',kind:'tachyon',tier:6,damage:48,shieldDamage:40,energy:16,rate:2.4,price:14200,color:'#bda4ff',projectileSpeed:1050,range:1400}
 ];
 for(const weapon of weapons)U.guns.push({...weapon,expansion:true});
})();
