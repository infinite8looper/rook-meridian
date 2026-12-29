import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../scripts/play/reference-set.mjs';
import {fma,pow} from '../scripts/play/portable-pow.mjs';

// Digests of x**y for x=1/1777 to 5000/1777, printed by Node 22.16.0 on arm64.
const node22={
 '0.8':'260046d7d85d4f290bc02871fee9c0eae5470caeec480b4085c7c25ca63f8734',
 '0.4464285714285714':'1f8c8e6e85fc360f846c68f89f7735e59d42f2ae77937f9649e92f8430357d7c',
 '2.24':'497585b6a641a9d74258e28ade6f849f47414c21c818338cb7ec1753b4489d8b',
 '2.28':'33aeab5b133bae3944af001503c779790665d776f2a50a381e9519a1c73d7652',
 '3':'31156d47a5bbe47bc1331ecfa4cf176b24e1bb486d042a9b8c43060dec28125b',
 '6':'4ae07804ebcd4831d57ca32ac3dfb20aacdf49862bf0c49083d900846c55cb9a'
};

test('portable powers repeat every bit of the engine that made the archived meshes',()=>{
 for(const [y,expected] of Object.entries(node22)){
  const values=Array.from({length:5000},(_,i)=>pow((i+1)/1777,+y));
  assert.equal(digest(JSON.stringify(values)),expected,'exponent '+y);
 }
});

test('fused products round once and unsupported powers are refused',()=>{
 const e=2**-52;
 assert.equal(fma(1+e,1-e,-1),-(e*e));
 assert.equal(fma(1+e,1+e,-(1+2*e)),e*e);
 assert.equal(fma(3,5,7),22);
 assert.equal(pow(0,.8),0);
 assert.equal(pow(1,2.24),1);
 for(const [x,y] of [[-1,.8],[2,0],[2,-1],[NaN,2.24],[Infinity,3],[2,2000]])
  assert.throws(()=>pow(x,y),RangeError);
});
