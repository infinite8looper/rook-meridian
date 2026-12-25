import {mairBoots} from './mair-boots.mjs';
import {mairBootDetails} from './mair-boot-details.mjs';
import {mairTrousers} from './mair-trousers.mjs';

export function mairLower(skin){
 return [...mairTrousers(skin),...mairBoots(),...mairBootDetails(1),...mairBootDetails(-1)];
}
