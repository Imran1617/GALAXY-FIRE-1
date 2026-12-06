const {test,expect}=require('@playwright/test');
const fs=require('fs');
test.setTimeout(240000);
test('render rifle grip-offset fit matrix across combat animations',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1100,height:850});
 await page.goto('http://127.0.0.1:4173/tests/three-gltf-candidate.html');
 await page.waitForFunction(()=>window.gf1Report || document.querySelector('#status')?.textContent.startsWith('GLTFLoader ERROR'),{timeout:90000}).catch(()=>{});
 const status=await page.locator('#status').textContent();
 const report=await page.evaluate(()=>window.gf1Report);
 if(!report) throw new Error('Candidate failed to initialize: '+status);
 expect(report.three).toBe('161');
 expect(report.meshCount).toBeGreaterThan(0);
 expect(report.skinnedMeshCount).toBeGreaterThan(0);
 expect(report.leftHandIK?.enabled).toBe(true);
 fs.mkdirSync('artifacts',{recursive:true});
 const rotations=[['y_plus_90',Math.PI/2],['y_minus_90',-Math.PI/2]];
 const offsets=[-0.05,0,0.05];
 const states=[
  ['idle',/^Rifle idle \(low ready\)$/i],
  ['aim',/^Rifle aim idle$/i],
  ['run',/^Rifle run$/i],
  ['reload',/^Rifle reload$/i]
 ];
 const extraStates=[
  ['walk_aiming',/^Rifle walk \(aiming\)$/i],
  ['sprint',/^Rifle sprint$/i],
  ['fire_single',/^Rifle fire \(single\)$/i],
  ['fire_auto',/^Rifle fire \(full auto\)$/i],
  ['walk_back_aiming',/^Rifle walk back \(aiming\)$/i],
  ['strafe_left_aiming',/^Rifle strafe left \(aiming\)$/i],
  ['strafe_right_aiming',/^Rifle strafe right \(aiming\)$/i],
  ['crouch_aim_idle',/^Crouch aim idle$/i],
  ['crouch_walk_aiming',/^Crouch walk \(aiming\)$/i]
 ];
 const expected={
  idle:'Rifle idle (low ready)',aim:'Rifle aim idle',run:'Rifle run',reload:'Rifle reload',
  walk_aiming:'Rifle walk (aiming)',sprint:'Rifle sprint',fire_single:'Rifle fire (single)',
  fire_auto:'Rifle fire (full auto)',walk_back_aiming:'Rifle walk back (aiming)',
  strafe_left_aiming:'Rifle strafe left (aiming)',strafe_right_aiming:'Rifle strafe right (aiming)',
  crouch_aim_idle:'Crouch aim idle',crouch_walk_aiming:'Crouch walk (aiming)'
 };
 for(const [rotation,angle] of rotations){
  for(const x of offsets){
   for(const z of offsets){
    const label='x_'+String(Math.round(x*100)).replace('-','m')+'_z_'+String(Math.round(z*100)).replace('-','m');
    await page.evaluate(a=>window.gf1SetWeaponRotation('y',a),angle);
    await page.evaluate(v=>window.gf1SetWeaponOffset(v.x,0,v.z),{x,z});
    await page.evaluate(()=>window.gf1CalibrateLeftHandGrip());
    for(const [state,pattern] of states){
     const chosen=await page.evaluate(p=>window.gf1Play(new RegExp(p,'i')),pattern.source);
     expect(chosen).toBe(expected[state]);
     await page.waitForTimeout(250);
     await page.screenshot({path:`artifacts/rifle-${rotation}-${label}-${state}.png`});
    }
    if(x===0&&z===0){
     for(const [state,pattern] of extraStates){
      const chosen=await page.evaluate(p=>window.gf1Play(new RegExp(p,'i')),pattern.source);
      expect(chosen).toBe(expected[state]);
      await page.waitForTimeout(250);
      await page.screenshot({path:`artifacts/rifle-${rotation}-${label}-${state}.png`});
     }
    }
   }
  }
 }
 await page.evaluate(()=>window.gf1SetWeaponRotation('y',Math.PI/2));
 await page.evaluate(()=>window.gf1SetWeaponOffset(0,0,0));
 const blend=await page.evaluate(()=>window.gf1PlayBlended('Rifle sprint','Rifle aim idle'));
 expect(blend.lowerTrackCount).toBeGreaterThan(0);
 expect(blend.upperTrackCount).toBeGreaterThan(0);
 await page.waitForTimeout(500);
 await page.screenshot({path:'artifacts/rifle-y_plus_90-sprint_blended_aim_upper.png'});
 const ikStates=[['Rifle aim idle','aim'],['Rifle walk (aiming)','walk_aiming'],['Rifle sprint','sprint'],['Crouch aim idle','crouch_aim'],['Crouch walk (aiming)','crouch_walk'],['Rifle reload','reload']];
 const ikResults=[];
 for(const [animation,label] of ikStates){
  const state=await page.evaluate(name=>window.gf1SetWeaponAnimation(name),animation);
  await page.waitForTimeout(450);
  const ik=await page.evaluate(()=>window.gf1GetLeftHandIKReport());
  expect(ik.enabled).toBe(!/reload/i.test(animation));
  ikResults.push({animation,label,enabled:ik.enabled});
  await page.screenshot({path:`artifacts/ik-left-hand-${label}.png`});
 }

 // User-directed placement check: keep the rifle lower, between both hands and
 // just beneath the left shoulder. Sweep only the weapon's local vertical offset
 // on the preferred +90 degree Y orientation and capture the same combat poses.
 const verticalFit=[];
 await page.evaluate(()=>window.gf1SetWeaponRotation('y',Math.PI/2));
 await page.evaluate(()=>window.gf1SetWeaponOffset(0,0,0));
 await page.evaluate(()=>window.gf1CalibrateLeftHandGrip());
 for(const y of [-0.36,-0.28,-0.20,-0.12,0]){
  // Keep the calibrated hand-to-rifle grip point fixed in weapon-local space.
  // Recalibrating after each offset would cancel the very offset being tested.
  await page.evaluate(v=>window.gf1SetWeaponOffset(0,v,0),y);
  const states=[['Rifle aim idle','aim'],['Rifle walk (aiming)','walk_aiming'],['Crouch aim idle','crouch_aim'],['Rifle reload','reload']];
  for(const [animation,label] of states){
   await page.evaluate(name=>window.gf1SetWeaponAnimation(name),animation);
   await page.waitForTimeout(400);
   await page.screenshot({path:`artifacts/rifle-lowered-y-${String(y).replace('-','m')}-${label}.png`});
  }
  verticalFit.push({localY:y});
 }
 report.userDirectedLoweredRifleFit=verticalFit;
 report.leftHandIKStates=ikResults;

 report.sprintAimBlend=blend;
 expect(errors).toEqual([]);
 report.rotations=rotations.map(([name,angle])=>({name,angle}));
 report.offsets=offsets;
 report.states=[...states,...extraStates].map(([name])=>name);
 fs.writeFileSync('artifacts/rifle-grip-offset-report.json',JSON.stringify(report,null,2));
});
