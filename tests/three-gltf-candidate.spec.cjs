const {test,expect}=require('@playwright/test');
const fs=require('fs');
test.setTimeout(180000);
test('render rifle-axis fit matrix across all combat animations',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1100,height:850});
 await page.goto('http://127.0.0.1:4173/tests/three-gltf-candidate.html');
 await page.evaluate(()=>window.gf1Ready);
 const report=await page.evaluate(()=>window.gf1Report);
 expect(report.three).toBe('161');
 expect(report.meshCount).toBeGreaterThan(0);
 expect(report.skinnedMeshCount).toBeGreaterThan(0);
 expect(report.clipNames.length).toBeGreaterThanOrEqual(3);
 fs.mkdirSync('artifacts',{recursive:true});
 const rotations=[
  ['zero','x',0],
  ['x_plus_90','x',Math.PI/2],
  ['x_minus_90','x',-Math.PI/2],
  ['y_plus_90','y',Math.PI/2],
  ['y_minus_90','y',-Math.PI/2],
  ['z_plus_90','z',Math.PI/2],
  ['z_minus_90','z',-Math.PI/2],
  ['x_plus_90_y_plus_90','combo',[Math.PI/2,Math.PI/2,0]],
  ['x_minus_90_y_plus_90','combo',[-Math.PI/2,Math.PI/2,0]],
  ['x_plus_90_y_minus_90','combo',[Math.PI/2,-Math.PI/2,0]],
  ['x_minus_90_y_minus_90','combo',[-Math.PI/2,-Math.PI/2,0]]
 ];
 const states=[
  ['idle',/^Rifle idle \(low ready\)$/i],
  ['aim',/^Rifle aim idle$/i],
  ['run',/^Rifle run$/i],
  ['reload',/^Rifle reload$/i]
 ];
 for(const [rotation,axis,angle] of rotations){
  if(axis==='combo') await page.evaluate(e=>window.gf1SetWeaponEuler(...e),angle);
  else await page.evaluate(({axis,angle})=>window.gf1SetWeaponRotation(axis,angle),{axis,angle});
  for(const [label,pattern] of states){
   const chosen=await page.evaluate(p=>window.gf1Play(new RegExp(p,'i')),pattern.source);
   expect(chosen).toBe(({idle:'Rifle idle (low ready)',aim:'Rifle aim idle',run:'Rifle run',reload:'Rifle reload'})[label]);
   await page.waitForTimeout(250);
   await page.screenshot({path:`artifacts/rifle-${rotation}-${label}.png`});
  }
 }
 expect(errors).toEqual([]);
 report.rotationMatrix=rotations.map(([name,axis,angle])=>({name,axis,angle}));
 report.states=states.map(([name])=>name);
 fs.writeFileSync('artifacts/rifle-axis-matrix-report.json',JSON.stringify(report,null,2));
});