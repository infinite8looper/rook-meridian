// Survey of the service stair for the lighting pass: node export.mjs out.json [apron]
import {writeFileSync} from 'node:fs';
import {game} from '../../../scripts/game-vm.mjs';
const run=game(),{assemble,bulbs,wet,deckView,origin}=run('serviceStairs'),wetViews=run('serviceStairs')[process.argv[3]==='apron'?'apronViews':'wetViews'],{survey,scale}=assemble();
const views=Object.fromEntries(Object.keys(wetViews).map(name=>[name,{...wetViews[name],...wetViews[name].low,top:deckView(name).top}]));
writeFileSync(process.argv[2],JSON.stringify({survey,scale,views,bulbs,wet,origin}));
console.log(survey.length+' triangles, chart scale '+scale.toFixed(3));
