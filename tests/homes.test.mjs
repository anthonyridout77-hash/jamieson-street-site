import assert from 'node:assert/strict';
import { HOMES, filterHomes } from '../js/homes.js';
const want = {
  G01:{level:'Ground',type:'C1',aspect:'N/W',beds:3,baths:2,internal:139,outdoor:92,total:231,cars:2},
  '101':{level:'Level 1',type:'House',aspect:'E/N/W',beds:4,baths:2,internal:231,outdoor:30,total:261,cars:3},
  '102':{level:'Level 1',type:'C2',aspect:'W/N',beds:3,baths:2,internal:158,outdoor:20,total:178,cars:2},
  '103':{level:'Level 1',type:'C3',aspect:'W/S',beds:3,baths:2,internal:152,outdoor:18,total:170,cars:2},
  '201':{level:'Level 2',type:'C4',aspect:'E/S',beds:3,baths:2,internal:155,outdoor:17,total:172,cars:2},
  '202':{level:'Level 2',type:'C5',aspect:'W/N',beds:3,baths:2,internal:158,outdoor:20,total:178,cars:2},
  '203':{level:'Level 2',type:'C6',aspect:'W/S',beds:3,baths:2,internal:152,outdoor:18,total:170,cars:2},
};
assert.equal(HOMES.length,7);
assert.deepEqual(HOMES.map(h=>h.id),['G01','101','102','103','201','202','203']);
for (const h of HOMES){
  for (const [k,v] of Object.entries(want[h.id])) assert.equal(h[k],v,`${h.id}.${k}`);
  assert.equal(h.internal+h.outdoor,h.total,`${h.id} total`);
  assert.equal(h.plan,`assets/plan-${h.id}.webp`);
  assert.ok(h.name && h.outdoorLabel);
}
assert.equal(HOMES[0].outdoorLabel,'Garden + patio');
assert.equal(HOMES[1].name,'The Queenslander home');
assert.equal(HOMES.reduce((s,h)=>s+h.internal,0),1145);
assert.equal(filterHomes(HOMES,{beds:4,level:'Level 2'}).length,0);
assert.equal(filterHomes(HOMES,{beds:3}).length,6);
assert.equal(filterHomes(HOMES,{beds:null,level:null}).length,7);
assert.deepEqual(filterHomes(HOMES,{level:'Level 1'}).map(h=>h.id),['101','102','103']);
console.log('homes: all passed');
