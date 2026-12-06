const {test,expect}=require('@playwright/test');
const fs=require('fs');
test('load GLB with production Three.js revision and render animation states',async({page})=>{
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
 const states=[['idle',/^Rifle idle \(low ready\)$/i],['aim',/^Rifle aim idle$/i],['run',/^Rifle run$/i],['reload',/^Rifle reload$/i]];
 for(const [label,pattern] of states){
  const chosen=await page.evaluate(p=>window.gf1Play(new RegExp(p,'i')),pattern.source);
  expect(chosen).toBe(({idle:'Rifle idle (low ready)',aim:'Rifle aim idle',run:'Rifle run',reload:'Rifle reload'})[label]);
  expect(chosen).toBe(({idle:'Idle',aim:'Rifle aim idle',run:'Run',reload:'Rifle reload'})[label]);
  await page.waitForTimeout(900);
  await page.screenshot({path:'artifacts/gf1-three-'+label+'.png'});
  report['selected_'+label]=chosen;
 }
 expect(errors).toEqual([]);
 fs.writeFileSync('artifacts/gf1-three-report.json',JSON.stringify(report,null,2));
});
