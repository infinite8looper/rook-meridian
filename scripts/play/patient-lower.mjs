import {patientTrousers} from './patient-trouser.mjs';
import {patientBoots} from './patient-boot.mjs';
import {details} from './patient-lower-detail.mjs';
export function patientLower(){
 const pants=patientTrousers();
 return [pants,...details([pants]),...patientBoots()];
}
export function lowerLining(parts){
 return parts.filter(m=>!['tread','heel'].includes(m.kind)).map(m=>({...m,
  kind:'reverse',name:'Back of '+m.name,triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
}
