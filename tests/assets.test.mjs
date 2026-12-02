import fs from 'node:fs';
const ids=['G01','101','102','103','201','202','203'];
const renders=['hero','street','garden','entry','massing','cover','south'];
const mats=['brick','concrete','batten','perf','glass','board'];
let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('FAIL',m);} };
const size=f=>fs.existsSync(f)?fs.statSync(f).size:-1;
for(const r of renders) for(const w of [800,1600]) for(const ext of ['jpg','webp']){
  const f=`assets/render-${r}-${w}.${ext}`; const s=size(f); ok(s>0,`${f} exists`); ok(s<400*1024,`${f} < 400KB (${s})`);
}
for(const m of mats) for(const ext of ['jpg','webp']){ const f=`assets/mat-${m}.${ext}`; const s=size(f); ok(s>0,`${f} exists`); ok(s<200*1024,`${f} <200KB`); }
for(const id of ids){ const f=`assets/plan-${id}.webp`; const s=size(f); ok(s>0,`${f} exists`); ok(s<400*1024,`${f} <400KB`); }
// width check via webp header (VP8X canvas or VP8/VP8L)
function webpWidth(f){const b=fs.readFileSync(f);const t=b.toString('ascii',12,16);
 if(t==='VP8X')return 1+b.readUIntLE(24,3); if(t==='VP8 ')return b.readUInt16LE(26)&0x3fff; if(t==='VP8L'){const v=b.readUInt32LE(21);return (v&0x3fff)+1;} return 0;}
for(const r of renders){const f=`assets/render-${r}-1600.webp`; if(size(f)>0) ok(webpWidth(f)>=1600,`${f} width>=1600 (${webpWidth(f)})`);}
console.log(fail?`assets: ${fail} failed`:'assets: all passed'); process.exit(fail?1:0);
