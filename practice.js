import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/utils/SkeletonUtils.js";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.1";

const SUPABASE_URL = "https://alyzpwzhsfdfzcvburlp.supabase.co";
const SUPABASE_KEY = "sb_publishable_GWgCa4ROhkEoVLwgGnSU4Q_xGu44qVL";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (selector) => document.querySelector(selector);
const lowPowerDevice=window.matchMedia("(max-width: 760px)").matches||(navigator.hardwareConcurrency||8)<=4;
window.gf1RenderProfile={lowPowerDevice,pixelRatio:Math.min(devicePixelRatio||1,lowPowerDevice?1:1.5),shadows:!lowPowerDevice};

// One original rigged operative is shared by the local player, practice AI and online opponents.
const operativeLoader = new GLTFLoader();
const operativeAssetPromise = operativeLoader.loadAsync("./assets/galaxy_fire_operative_rigged_001.glb")
 .then((gltf) => gltf)
 .catch((error) => {
  console.error("GALAXY FIRE 1 operative GLB failed to load.", error);
  const message = document.querySelector("#message");
  if (message) message.textContent = "OPERATIVE MODEL FAILED TO LOAD — CHECK ASSET CONNECTION";
  return null;
});
function attachOperativeVisual(root, role) {
 if (root.userData.gf1ModelLoading || root.userData.gf1Model) return;
 root.userData.gf1ModelLoading = true;
 operativeAssetPromise.then((gltf) => {
  if (!gltf || !root.parent) return;
  const model = cloneSkeleton(gltf.scene);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 2.55 / Math.max(size.y, 0.001);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  // The in-game camera and weapon direction use -Z as forward.
  model.rotation.y = Math.PI;
  let hiddenHeadgear=0;
  model.traverse((node) => {
   if (/^(Helmet_shell|Helmet_brow|Visor|Visor_glint|Respirator|Helmet_ear_-?1|Unit_beacon)$/i.test(node.name)) {
    node.visible=false;hiddenHeadgear++;
   }
   if (node.isMesh) {
    node.castShadow = !lowPowerDevice;
    node.receiveShadow = !lowPowerDevice;
    if (node.material) {
     const materials = Array.isArray(node.material) ? node.material : [node.material];
     materials.forEach((material) => { material.side = THREE.FrontSide; });
    }
   }
  });
  root.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
  root.userData.gf1Model = model;
  root.userData.gf1ModelMixer = mixer;
  root.userData.gf1ModelActions = actions;
  root.userData.gf1ModelAction = null;
  root.userData.gf1Role = role;
  setOperativeAnimation(root, "GF1_Idle_Breathing");
  window.gf1GameOperativeStatus = window.gf1GameOperativeStatus || {};
  window.gf1GameOperativeStatus[role] = {
   loaded: true,
   animations: Object.keys(actions),
   skeletonBones: model.getObjectByProperty("type", "SkinnedMesh")?.skeleton?.bones?.length || 0,
   faceVisible: Boolean(model.getObjectByName("Head")?.visible),
   headgearHidden: hiddenHeadgear
  };
  window.dispatchEvent(new CustomEvent("gf1-game-operative-loaded", { detail: { role, ...window.gf1GameOperativeStatus[role] } }));
 });
}
function setOperativeAnimation(root, clipName) {
 const data = root.userData;
 const next = data.gf1ModelActions?.[clipName];
 if (!next || data.gf1ModelAction === next) return;
 const previous = data.gf1ModelAction;
 next.reset().fadeIn(previous ? 0.18 : 0).play();
 if (previous) previous.fadeOut(0.18);
 data.gf1ModelAction = next;
}
function updateOperativeVisual(root, clipName, delta) {
 if (!root.userData.gf1ModelMixer) return;
 setOperativeAnimation(root, clipName);
 root.userData.gf1ModelMixer.update(delta);
}

const canvas = document.querySelector("#game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPowerDevice, powerPreference: "high-performance" });
renderer.setPixelRatio(window.gf1RenderProfile.pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !lowPowerDevice;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bb9c4);
scene.fog = new THREE.Fog(0x8bb9c4, 35, 110);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 160);
scene.add(new THREE.HemisphereLight(0xd8f4ff, 0x344333, 2.0));
const sun = new THREE.DirectionalLight(0xffe4b4, 2.7);
sun.position.set(-20, 35, 18); sun.castShadow = !lowPowerDevice; scene.add(sun);

const themes = {
 lion_island: { ground:0x526b4b, accent:0x3a5c47, sky:0x8bb9c4, hut:0x75634b },
 sunfall: { ground:0x9a8058, accent:0xb48c57, sky:0xe3b88a, hut:0x72513b },
 shadowland: { ground:0x454957, accent:0x38384a, sky:0x77778e, hut:0x383b4b }
};
const params = new URLSearchParams(location.search);
const mapKey = params.get("map") || "lion_island";
const modeKey = params.get("mode") || "battle_royale";
const theme = themes[mapKey] || themes.lion_island;
scene.background.setHex(theme.sky); scene.fog.color.setHex(theme.sky);
const groundMat = new THREE.MeshStandardMaterial({color:theme.ground,roughness:1});
let shoreMat=null;
if(mapKey==="lion_island"){
 const water=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x15566b,roughness:.22,metalness:.12}));
 water.rotation.x=-Math.PI/2;water.position.y=-.22;scene.add(water);
 shoreMat=new THREE.MeshStandardMaterial({color:0xb5a27c,roughness:1});
 const shore=new THREE.Mesh(new THREE.RingGeometry(76,79,96),shoreMat);
 shore.rotation.x=-Math.PI/2;shore.position.y=.012;scene.add(shore);
}
const groundGeometry=mapKey==="lion_island"?new THREE.CircleGeometry(76,96):new THREE.PlaneGeometry(180,180);
const ground = new THREE.Mesh(groundGeometry,groundMat);
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

// Local, self-hosted CC0 glTF map assets. The service worker caches these same-origin files.
const mapAssetLoader=new GLTFLoader();
const mapAssetGroup=new THREE.Group();scene.add(mapAssetGroup);
const mapAssetStatus={map:mapKey,loaded:[],failed:[],textures:[],textureFailures:[],instances:0,ready:false};
window.gf1MapAssetStatus=mapAssetStatus;
const mapAssetJobs=[];
const mapTextureJobs=[];
function loadGroundTexture(id,material,repeat=16){
 const root=`./assets/map-assets/textures/${id}/`;
 const loader=new THREE.TextureLoader();
 const job=Promise.all([
  loader.loadAsync(root+"diff_1k.jpg"),
  loader.loadAsync(root+"rough_1k.jpg")
 ]).then(([diffuse,roughness])=>{
  for(const texture of [diffuse,roughness]){
   texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;
   texture.repeat.set(repeat,repeat);texture.generateMipmaps=true;
   texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  }
  diffuse.colorSpace=THREE.SRGBColorSpace;
  roughness.colorSpace=THREE.NoColorSpace;
  material.map=diffuse;material.roughnessMap=roughness;material.roughness=1;material.metalness=0;material.needsUpdate=true;
  mapAssetStatus.textures.push(id);
 }).catch(error=>{
  mapAssetStatus.textureFailures.push({id,error:String(error)});
  console.error("GALAXY FIRE 1 ground texture failed:",id,error);
 });
 mapTextureJobs.push(job);
}
const groundTextureId=mapKey==="lion_island"?"forest_ground_05":mapKey==="sunfall"?"dry_ground_01":"concrete_floor_worn_02";
loadGroundTexture(groundTextureId,groundMat,mapKey==="shadowland"?12:18);
if(shoreMat)loadGroundTexture("coast_sand_01",shoreMat,12);
function queueMapAsset(id,placements){
 const path=`./assets/map-assets/models/${id}/${id}_1k.gltf`;
 const job=mapAssetLoader.loadAsync(path).then(gltf=>{
  for(const placement of placements){
   const model=gltf.scene.clone(true);
   const bounds=new THREE.Box3().setFromObject(model);
   const center=bounds.getCenter(new THREE.Vector3());
   const scale=placement.scale??1;
   model.scale.setScalar(scale);
   model.position.set(placement.x-center.x*scale,(placement.y??0)-bounds.min.y*scale,placement.z-center.z*scale);
   model.rotation.y=placement.rotation??0;
   model.traverse(node=>{
    if(node.isMesh){node.castShadow=false;node.receiveShadow=false;node.frustumCulled=true;}
   });
   mapAssetGroup.add(model);
   mapAssetStatus.instances++;
  }
  mapAssetStatus.loaded.push(id);
 }).catch(error=>{
  mapAssetStatus.failed.push({id,error:String(error)});
  console.error("GALAXY FIRE 1 map asset failed:",id,error);
 });
 mapAssetJobs.push(job);
}
const buildingColliders=[];
const buildingEntrances=[];
function building(x,z,w=6,d=5){
 const group=new THREE.Group();
 const wallMat=new THREE.MeshStandardMaterial({color:theme.hut,roughness:.92});
 const trimMat=new THREE.MeshStandardMaterial({color:0x343d42,roughness:.8});
 // Open-plan shell: separate walls leave a real doorway and a visible interior.
 const wallH=3.4, wallT=.28, frontZ=d/2-wallT/2;
 const floor=new THREE.Mesh(new THREE.BoxGeometry(w-.3,.16,d-.3),new THREE.MeshStandardMaterial({color:0x655d50,roughness:1}));
 floor.position.y=.08;floor.receiveShadow=true;group.add(floor);
 const backWall=new THREE.Mesh(new THREE.BoxGeometry(w,wallH,wallT),wallMat);
 backWall.position.set(0,wallH/2,-d/2+wallT/2);group.add(backWall);
 buildingColliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2-wallT/2,maxZ:z-d/2+wallT/2});
 for(const side of [-1,1]){
  const sideWall=new THREE.Mesh(new THREE.BoxGeometry(wallT,wallH,d),wallMat);
  sideWall.position.set(side*(w/2-wallT/2),wallH/2,0);group.add(sideWall);
  buildingColliders.push({minX:x+side*(w/2-wallT/2)-wallT/2,maxX:x+side*(w/2-wallT/2)+wallT/2,minZ:z-d/2,maxZ:z+d/2});
  const frontWing=new THREE.Mesh(new THREE.BoxGeometry((w-1.25)/2,wallH,wallT),wallMat);
  frontWing.position.set(side*(w+1.25)/4,wallH/2,frontZ);group.add(frontWing);
  const wingWidth=(w-1.25)/2;
  buildingColliders.push({minX:x+side*(w+1.25)/4-wingWidth/2,maxX:x+side*(w+1.25)/4+wingWidth/2,minZ:z+frontZ-wallT/2,maxZ:z+frontZ+wallT/2});
 }
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.25,.48,wallT),wallMat);
 lintel.position.set(0,wallH-.24,frontZ);group.add(lintel);
 // Interior partition creates two rooms; a central gap keeps them connected.
 const partitionZ=z;
 for(const side of [-1,1]){
  const segmentWidth=(w-1.15)/2;
  const partition=new THREE.Mesh(new THREE.BoxGeometry(segmentWidth,2.8,.2),wallMat);
  partition.position.set(x+side*(segmentWidth/2+.575),1.4,partitionZ);scene.add(partition);
  partition.castShadow=true;partition.receiveShadow=true;
  buildingColliders.push({minX:x+side*(segmentWidth/2+.575)-segmentWidth/2,maxX:x+side*(segmentWidth/2+.575)+segmentWidth/2,minZ:partitionZ-.1,maxZ:partitionZ+.1});
 }
 // Interior wall lamps and a compact storage shelf make rooms readable.
 const lampMat=new THREE.MeshStandardMaterial({color:0xffd58a,emissive:0x6a4317,roughness:.4});
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.16),lampMat);
 lamp.position.set(x,2.8,z-d/2+.35);scene.add(lamp);
 const shelf=new THREE.Mesh(new THREE.BoxGeometry(1.35,.85,.38),trimMat);
 shelf.position.set(x-w*.27,.5,z-d*.24);scene.add(shelf);
 [backWall,...group.children.filter(c=>c.geometry===undefined)].forEach(()=>{});
 group.children.forEach(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
 const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.82,1.8,4),trimMat);
 roof.rotation.y=Math.PI/4; roof.position.y=4.2; roof.castShadow=true; group.add(roof);
 // Door is shown swung open so the entrance stays genuinely traversable.
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.05,2.15,.12),trimMat);
 door.position.set(-.92,1.08,d/2-.18);door.rotation.y=-Math.PI/2;group.add(door);
 const doorHandle=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshStandardMaterial({color:0xe4bd72,metalness:.7,roughness:.3}));
 doorHandle.position.set(-.92,1.05,d/2-.72);group.add(doorHandle);
 buildingEntrances.push({x,z,halfWidth:.57,frontZ:z+d/2,insideBack:z-d/2,insideHalfWidth:w/2-.5});
 // Three shallow, traversable steps lead up to the open doorway.
 for(let step=0;step<3;step++){
  const rise=(step+1)*.06, tread=new THREE.Mesh(new THREE.BoxGeometry(1.2,.12,.42),trimMat);
  tread.position.set(0,rise/2,d/2+.84-step*.42);tread.receiveShadow=true;group.add(tread);
 }
 const glassMat=new THREE.MeshStandardMaterial({color:0x6cb7c7,metalness:.35,roughness:.22,emissive:0x102c35});
 for(const side of [-1,1]){
  const windowMesh=new THREE.Mesh(new THREE.BoxGeometry(1.05,.82,.1),glassMat);
  windowMesh.position.set(side*w*.29,2.15,d/2+.08);group.add(windowMesh);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(1.3,.12,.18),trimMat);
  sill.position.set(side*w*.29,1.7,d/2+.13);group.add(sill);
 }
 const awning=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.16,.85),trimMat);
 awning.position.set(0,3.05,d/2+.4);group.add(awning);
 group.position.set(x,0,z);scene.add(group);
}

building(-13,-12,7,6);building(14,-17,8,6);building(-17,16,6,7);building(18,15,7,7);
// Three original arena landmarks make the selected map readable at a glance.
const roadMat=new THREE.MeshStandardMaterial({color:mapKey==="sunfall"?0x665746:0x343d40,roughness:1});
loadGroundTexture("asphalt_03",roadMat,10);
const road=new THREE.Mesh(new THREE.PlaneGeometry(82,6),roadMat);
road.rotation.x=-Math.PI/2;road.position.set(0,.025,4);road.receiveShadow=true;scene.add(road);
const stripeMat=new THREE.MeshBasicMaterial({color:mapKey==="shadowland"?0x8a8790:0xe0d2a0});
for(let x=-38;x<40;x+=8){
 const stripe=new THREE.Mesh(new THREE.PlaneGeometry(3,.13),stripeMat);
 stripe.rotation.x=-Math.PI/2;stripe.position.set(x,.045,4);scene.add(stripe);
}
// Map dressing uses the downloaded CC0 PBR models rather than placeholder dodecahedrons.
const crateMat=new THREE.MeshStandardMaterial({color:mapKey==="sunfall"?0x80613d:0x5d624f,roughness:.9});
const metalMat=new THREE.MeshStandardMaterial({color:0x46545b,metalness:.55,roughness:.55});
for(const [x,z] of [[-9,-7],[10,-12],[-21,12],[22,12],[-34,5],[34,-5]]){
 const crate=new THREE.Group();
 const box=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.05,1.05),crateMat);
 box.position.y=.55;box.castShadow=true;box.receiveShadow=true;crate.add(box);
 for(const y of [.18,.9]){
  const band=new THREE.Mesh(new THREE.BoxGeometry(1.2,.09,1.1),metalMat);band.position.y=y;crate.add(band);
 }
 crate.position.set(x,0,z);crate.rotation.y=(x-z)*.07;scene.add(crate);
}
for(let side of [-1,1]){
 for(let n=0;n<7;n++){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.16,1.05,.16),metalMat);
  post.position.set(side*(9+n*1.3),.52,-23);post.castShadow=true;scene.add(post);
  if(n<6){
   const rail=new THREE.Mesh(new THREE.BoxGeometry(1.3,.12,.12),crateMat);
   rail.position.set(side*(9+n*1.3+.65),.72,-23);scene.add(rail);
  }
 }
}
function arenaBox(x,y,z,w,h,d,color){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.85}));
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function arenaCylinder(x,y,z,r1,r2,h,color,segments=8){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),new THREE.MeshStandardMaterial({color,metalness:.25,roughness:.65}));
 mesh.position.set(x,y,z);mesh.castShadow=true;scene.add(mesh);return mesh;
}
if(mapKey==="lion_island"){
 // Coastal beacon and palm-side supply pier.
 arenaCylinder(-31,5,-29,.7,1.15,10,0xe2d8bd,10);
 arenaCylinder(-31,10.2,-29,.95,.95,.65,0xe56d43,10);
 arenaBox(-25,.35,-29,13,.5,4,0x765d43);
 for(let x=-30;x<=-20;x+=2)arenaBox(x,.9,-31,.16,1.2,.16,0x453d32);
}else if(mapKey==="sunfall"){
 // Desert communications mast with a broad solar canopy.
 arenaBox(29,3,-28,.55,6,.55,0x50463b);
 arenaBox(29,6.1,-28,7,.18,3.8,0x3f5360);
 for(let x=26;x<=32;x+=2)arenaBox(x,6.25,-28,.08,.08,3.4,0x9ab5bd);
 arenaCylinder(29,7.3,-28,.28,.28,1.8,0xd6a45e,8);
}else{
 // Ruined frontier arch, broken into two uneven stone supports.
 arenaBox(-30,3,-28,2,6,2,0x343641);
 arenaBox(-24,2.2,-28,2,4.4,2,0x343641);
 arenaBox(-27,5.5,-28,7,.8,2.1,0x454653).rotation.z=-.08;
 arenaBox(-27,.55,-28,9,1.1,2.6,0x30333d);
}

// Load only the PBR models used by the selected map; placements stay outside the central spawn lanes.
const islandShrubs=[
 {x:-9,z:-14,scale:1.15},{x:-12,z:12,scale:1.1},{x:10,z:-30,scale:1.1},{x:13,z:15,scale:1.15}
];
const desertShrubs=[
 {x:-10,z:-14,scale:1.05},{x:-12,z:25,scale:1.1},{x:12,z:22,scale:1.05}
];
const cityShrubs=[
 {x:-10,z:-14,scale:.9},{x:12,z:24,scale:.9}
];
if(mapKey==="lion_island"){
 queueMapAsset("modular_fort_01",[{x:0,z:-21,scale:.25,rotation:-.25}]);
 queueMapAsset("modular_wooden_pier",[{x:-9,z:-18,scale:.8,rotation:Math.PI/2}]);
 queueMapAsset("shrub_02",islandShrubs);
}else if(mapKey==="sunfall"){
 queueMapAsset("quiver_tree_02",[
  {x:4,z:-10,scale:3.1},{x:13,z:22,scale:2.2},{x:-13,z:-24,scale:2.4}
 ]);
 queueMapAsset("namaqualand_boulder_02",[
  {x:-6,z:-10,scale:1.8},{x:10,z:14,scale:1.5},{x:4,z:-24,scale:1.4}
 ]);
 queueMapAsset("shrub_02",desertShrubs);
}else{
 queueMapAsset("modular_urban_apartments_facade",[
  {x:0,z:-16,scale:.62,rotation:0}
 ]);
 queueMapAsset("modular_fort_01",[{x:0,z:-39,scale:.24,rotation:Math.PI/2}]);
 queueMapAsset("shrub_02",cityShrubs);
}
Promise.all([...mapAssetJobs,...mapTextureJobs]).then(()=>{
 mapAssetStatus.loaded.sort();
 mapAssetStatus.textures.sort();
 mapAssetStatus.ready=true;
 window.dispatchEvent(new CustomEvent("gf1-map-assets-ready",{detail:{...mapAssetStatus}}));
});

const coverMat=new THREE.MeshStandardMaterial({color:0x596b6e});
for(let i=0;i<12;i++){
 const box=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.3,1.6),coverMat);
 box.position.set((Math.random()-.5)*42,.65,(Math.random()-.5)*42);box.castShadow=true;box.receiveShadow=true;scene.add(box);
}
const player=new THREE.Group();scene.add(player);
const operativeRig=new THREE.Group();player.add(operativeRig);
attachOperativeVisual(operativeRig,"player");
const arms=[],legs=[];
const gun={position:{x:0,y:1.55,z:-.55}};
const magazine={visible:true,position:{y:1.34}};
const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),new THREE.MeshBasicMaterial({color:0xffd16a}));
muzzle.position.set(.24,1.58,-1.12);muzzle.visible=false;operativeRig.add(muzzle);
const impactFlash=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:0xffb24a,transparent:true,opacity:.9}));
impactFlash.visible=false;scene.add(impactFlash);
let reloadProgress=0,reloadDuration=0;
// Low rocks and broken concrete give each arena cover silhouettes.
// Low-poly placeholder rocks removed; map-specific photogrammetry assets are placed below.

player.position.set(0,0,0);


const insertionAircraft=new THREE.Group();scene.add(insertionAircraft);
const aircraftBodyMat=new THREE.MeshStandardMaterial({color:0x273945,metalness:.48,roughness:.5});
const aircraftWingMat=new THREE.MeshStandardMaterial({color:0x405a66,metalness:.35,roughness:.58});
const aircraftGlassMat=new THREE.MeshStandardMaterial({color:0x76c9dc,metalness:.55,roughness:.22,transparent:true,opacity:.82});
function aircraftBox(parent,w,h,d,mat,x,y,z){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function aircraftCylinder(parent,r1,r2,len,mat,x,y,z){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,12),mat);mesh.rotation.z=Math.PI/2;mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;}
aircraftCylinder(insertionAircraft,.72,.82,13,aircraftBodyMat,0,0,0);
aircraftBox(insertionAircraft,1.8,.16,14,aircraftWingMat,0,-.08,0);
aircraftBox(insertionAircraft,.9,.12,4.2,aircraftWingMat,-5.7,.28,0);
aircraftBox(insertionAircraft,.65,.1,4.5,aircraftWingMat,5.8,.18,0);
for(const z of [-2.9,2.9]){aircraftCylinder(insertionAircraft,.34,.34,2.1,aircraftBodyMat,0,-.12,z);aircraftBox(insertionAircraft,.18,.55,.18,aircraftBodyMat,0,.15,z);}
for(const z of [-.42,.42]){const glass=aircraftBox(insertionAircraft,.08,.52,.5,aircraftGlassMat,6.48,.25,z);glass.rotation.z=-.18;}
const tailFin=aircraftBox(insertionAircraft,.22,1.5,1.5,aircraftWingMat,-6.35,.72,0);tailFin.rotation.z=-.12;
insertionAircraft.position.set(-72,38,4);
const parachute=new THREE.Group();parachute.visible=false;player.add(parachute);
const canopyMat=new THREE.MeshStandardMaterial({color:0xe0a83f,side:THREE.DoubleSide,roughness:.72,metalness:.05});
const canopy=new THREE.Mesh(new THREE.SphereGeometry(4.8,24,12,0,Math.PI*2,0,Math.PI/2),canopyMat);canopy.position.y=8.3;canopy.scale.set(1,.62,1);canopy.castShadow=true;parachute.add(canopy);
const canopyBand=new THREE.Mesh(new THREE.TorusGeometry(4.78,.09,6,32),new THREE.MeshStandardMaterial({color:0x243a49,roughness:.8}));canopyBand.rotation.x=Math.PI/2;canopyBand.position.y=8.3;parachute.add(canopyBand);
const suspensionMat=new THREE.LineBasicMaterial({color:0xf1e7c9,transparent:true,opacity:.9});
for(let n=0;n<12;n++){const angle=n/12*Math.PI*2,x=Math.cos(angle)*4.65,z=Math.sin(angle)*4.65;const cord=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,8.3,z),new THREE.Vector3(0,2.55,0)]),suspensionMat);parachute.add(cord);}
window.gf1LandingComplete=false;
const insertion={active:true,elapsed:0,descentStarted:false,descentElapsed:0,duration:7.1,landed:false};
player.position.set(0,31,0);
function updateInsertion(dt){
 insertion.elapsed+=dt;
 window.gf1LandingElapsed=insertion.elapsed;
 window.gf1DescentElapsed=insertion.descentElapsed;
 window.gf1LandingStarted=insertion.descentStarted;
 insertionAircraft.position.x=-72+insertion.elapsed*18;insertionAircraft.position.y=38+Math.sin(insertion.elapsed*1.7)*.28;insertionAircraft.rotation.z=Math.sin(insertion.elapsed*1.2)*.012;
 if(insertion.elapsed>8.1&&insertionAircraft.parent)scene.remove(insertionAircraft);
 if(insertion.elapsed>=2.55&&!insertion.descentStarted){insertion.descentStarted=true;parachute.visible=true;const message=$("#message");if(message)message.textContent="JUMP! PARACHUTE DEPLOYED";}
 if(insertion.descentStarted){
  insertion.descentElapsed+=dt;const t=THREE.MathUtils.clamp(insertion.descentElapsed/insertion.duration,0,1),eased=1-Math.pow(1-t,1.18);
  player.position.y=31*(1-eased);player.position.x=Math.sin(insertion.descentElapsed*.72)*.65;player.position.z=Math.cos(insertion.descentElapsed*.55)*.45;parachute.rotation.z=Math.sin(insertion.elapsed*1.6)*.035;
  if(t>=1&&!insertion.landed){insertion.landed=true;window.gf1LandingComplete=true;insertion.active=false;player.position.y=0;parachute.visible=false;const message=$("#message");if(message)message.textContent="LANDING COMPLETE — OPERATIVE DEPLOYED";if(!audioState.muted&&!battleVoiceState.landingPlayed){battleVoiceState.landingPlayed=true;speakBattleEntry();}}
 }
}

const bots=[];
const barBackMat=new THREE.MeshBasicMaterial({color:0x172027,depthTest:false,transparent:true,opacity:.9});
const barFillMat=new THREE.MeshBasicMaterial({color:0x52e58c,depthTest:false});
function makeHealthBar(){
 const group=new THREE.Group();
 const back=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.12),barBackMat);back.position.z=0;back.renderOrder=20;group.add(back);
 const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.065),barFillMat);fill.position.set(0,0,.012);fill.renderOrder=21;group.add(fill);
 scene.add(group);return {group,fill};
}
for(let i=0;i<(modeKey === "clash_squad" ? 4 : 8);i++){
 const bot=new THREE.Group();scene.add(bot);
 attachOperativeVisual(bot,"practice_enemy_"+i);
 const indoorSpawns=[[-10,0],[10,0],[0,-11],[0,11]];
 if(i<indoorSpawns.length){bot.position.set(indoorSpawns[i][0]+(Math.random()-.5)*1.4,0,indoorSpawns[i][1]+(Math.random()-.5)*1.5);}
 else{bot.position.set((Math.random()-.5)*34,0,-12-Math.random()*26);}
 const bar=makeHealthBar();
 const squadRoles=["POINTMAN","FLANKER","SUPPORT","MARKSMAN"];
 bot.userData={hp:100,alive:true,phase:Math.random()*6,healthBar:bar,arms:[],legs:[],attackCooldown:1+Math.random()*2,attackWindup:0,strafe:Math.random()<.5?-1:1,botIndex:i,role:squadRoles[i%4],coverTarget:null,coverTimer:0,retreating:false};
 bots.push(bot);
}
const audioState={context:null,master:null,music:null,sfx:null,muted:false,started:false,stepClock:0};
function audioContext(){
 if(audioState.context)return audioState.context;
 const Ctx=window.AudioContext||window.webkitAudioContext;
 if(!Ctx)return null;
 const ctx=new Ctx();
 const master=ctx.createGain(),music=ctx.createGain(),sfx=ctx.createGain();
 master.gain.value=.78;music.gain.value=.22;sfx.gain.value=.82;
 music.connect(master);sfx.connect(master);master.connect(ctx.destination);
 audioState.context=ctx;audioState.master=master;audioState.music=music;audioState.sfx=sfx;
 return ctx;
}
function tone(freq,duration,wave="sine",gain=.12,when=0,slide=null,bus="sfx"){
 const ctx=audioContext();if(!ctx)return;
 const osc=ctx.createOscillator(),amp=ctx.createGain(),start=ctx.currentTime+when;
 osc.type=wave;osc.frequency.setValueAtTime(freq,start);
 if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(20,slide),start+duration);
 amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),start+.012);
 amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
 osc.connect(amp);amp.connect(audioState[bus]);osc.start(start);osc.stop(start+duration+.03);
}
function noiseBurst(duration,gain,frequency=1400){
 const ctx=audioContext();if(!ctx)return;
 const length=Math.max(1,Math.floor(ctx.sampleRate*duration)),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
 src.buffer=buffer;filter.type="lowpass";filter.frequency.value=frequency;
 amp.gain.setValueAtTime(gain,ctx.currentTime);amp.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
 src.connect(filter);filter.connect(amp);amp.connect(audioState.sfx);src.start();src.stop(ctx.currentTime+duration);
}
function startAmbientMusic(){
 const ctx=audioContext();if(!ctx||audioState.started)return;
 audioState.started=true;
 const pad=[110,164.81,220];
 pad.forEach((freq,i)=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
  osc.type=i===1?"triangle":"sine";osc.frequency.value=freq;filter.type="lowpass";filter.frequency.value=520;
  gain.gain.value=i===0?.12:.055;osc.connect(filter);filter.connect(gain);gain.connect(audioState.music);osc.start();
 });
 const pulse=ctx.createOscillator(),pulseGain=ctx.createGain();
 pulse.type="sine";pulse.frequency.value=.12;pulseGain.gain.value=.045;
 pulse.connect(pulseGain);pulseGain.connect(audioState.music.gain);pulse.start();
}
const battleVoiceState={started:false,landingPlayed:false};
function speakBattleEntry(){
 if(audioState.muted||!("speechSynthesis" in window))return;
 try{
  const line=new SpeechSynthesisUtterance("Allahu Akbar");
  line.lang="ar-SA";line.rate=.88;line.pitch=.92;line.volume=.9;
  const voices=window.speechSynthesis.getVoices();
  const arabicVoice=voices.find(voice=>/^ar([_-]|$)/i.test(voice.lang));
  if(arabicVoice)line.voice=arabicVoice;
  window.speechSynthesis.speak(line);
 }catch(e){}
}
function triggerBattleEntryVoices(){
 if(battleVoiceState.started||audioState.muted)return;
 battleVoiceState.started=true;speakBattleEntry();
 // Landing announcement is fired by the actual touchdown event.
}
function unlockAudio(){
 const ctx=audioContext();if(!ctx)return;
 if(ctx.state==="suspended")ctx.resume();
 startAmbientMusic();
 triggerBattleEntryVoices();
}
function playGunshot(){
 noiseBurst(.19,.42,1900);tone(92,.16,"triangle",.32,0,42);tone(680,.055,"square",.055);
}
function playEnemyShot(){noiseBurst(.12,.18,1250);tone(76,.12,"triangle",.12,0,38);}
function playReload(){tone(620,.045,"square",.09);tone(390,.07,"square",.08,.16);tone(780,.055,"square",.08,.52);}
function playHit(){tone(260,.11,"sawtooth",.1,0,120);}
function playElimination(){
 tone(520,.12,"triangle",.16);tone(780,.16,"triangle",.14,.11);tone(1040,.22,"sine",.12,.23);
 if("speechSynthesis" in window&&audioState.context){
  try{window.speechSynthesis.cancel();const cue=new SpeechSynthesisUtterance("Target eliminated");cue.rate=1.12;cue.pitch=.72;cue.volume=.48;window.speechSynthesis.speak(cue);}catch(e){}
 }
}
function playFootstep(crouch=false){
 noiseBurst(.055,crouch?.035:.075,420);tone(crouch?68:92,.07,"sine",crouch?.025:.045,0,52);
}
function toggleGameAudio(){
 unlockAudio();audioState.muted=!audioState.muted;
 if(audioState.master)audioState.master.gain.setTargetAtTime(audioState.muted?0:.78,audioState.context.currentTime,.04);
 const button=$("#soundToggle");if(button)button.textContent=audioState.muted?"SOUND OFF":"SOUND ON";
}
document.addEventListener("pointerdown",unlockAudio,{once:true});
document.addEventListener("keydown",unlockAudio,{once:true});
const raycaster=new THREE.Raycaster();
function createEnemyTracer(bot){
 const start=new THREE.Vector3(bot.position.x,1.58,bot.position.z);
 const end=new THREE.Vector3(player.position.x,1.38,player.position.z);
 const geometry=new THREE.BufferGeometry().setFromPoints([start,end]);
 const beam=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xff6658,transparent:true,opacity:.88}));
 scene.add(beam);
 setTimeout(()=>{scene.remove(beam);geometry.dispose();},115);
}
// AABB helpers are shared by player movement, enemy navigation and bullet occlusion.
function blockedByBuilding(origin,target,padding=0){
 const delta=target.clone().sub(origin),distance=delta.length();
 if(distance<.001)return false;
 const ray=new THREE.Ray(origin,delta.normalize());
 for(const wall of buildingColliders){
  const box=new THREE.Box3(
   new THREE.Vector3(wall.minX-padding,0,wall.minZ-padding),
   new THREE.Vector3(wall.maxX+padding,3.35,wall.maxZ+padding)
  );
  const hit=ray.intersectBox(box,new THREE.Vector3());
  if(hit&&origin.distanceTo(hit)<distance-.22)return true;
 }
 return false;
}
function moveActorWithCollision(actor,dx,dz,radius=.38){
 const oldX=actor.position.x,oldZ=actor.position.z;
 actor.position.x=THREE.MathUtils.clamp(oldX+dx,-48,48);
 for(const wall of buildingColliders){
  if(actor.position.x+radius>wall.minX&&actor.position.x-radius<wall.maxX&&oldZ+radius>wall.minZ&&oldZ-radius<wall.maxZ){actor.position.x=oldX;break;}
 }
 actor.position.z=THREE.MathUtils.clamp(oldZ+dz,-48,48);
 for(const wall of buildingColliders){
  if(actor.position.x+radius>wall.minX&&actor.position.x-radius<wall.maxX&&actor.position.z+radius>wall.minZ&&actor.position.z-radius<wall.maxZ){actor.position.z=oldZ;break;}
 }
}
function getBuildingAt(x,z){
 return buildingEntrances.find(entry=>Math.abs(x-entry.x)<entry.insideHalfWidth&&z<entry.frontZ-.18&&z>entry.insideBack+.18)||null;
}
function getEnemyWaypoint(bot,playerTarget){
 const from=getBuildingAt(bot.position.x,bot.position.z),to=getBuildingAt(playerTarget.x,playerTarget.z);
 if(from===to)return playerTarget.clone();
 const entry=from||to;
 if(!entry)return playerTarget.clone();
 // Use the central partition gap, then the front doorway, as a simple indoor nav route.
 const midZ=entry.z;
 if(from){
  if(Math.abs(bot.position.x-entry.x)>.42||Math.abs(bot.position.z-midZ)>.48)return new THREE.Vector3(entry.x,0,midZ);
  return new THREE.Vector3(entry.x,0,entry.frontZ+1.15);
 }
 if(to){
  if(Math.abs(bot.position.x-entry.x)>.42||Math.abs(bot.position.z-(entry.frontZ+1.15))>.65)return new THREE.Vector3(entry.x,0,entry.frontZ+1.15);
  return new THREE.Vector3(entry.x,0,midZ);
 }
 return playerTarget.clone();
}

const tacticalCoverSpots=buildingEntrances.flatMap(entry=>[
 new THREE.Vector3(entry.x-entry.insideHalfWidth-1.05,0,entry.z),
 new THREE.Vector3(entry.x+entry.insideHalfWidth+1.05,0,entry.z),
 new THREE.Vector3(entry.x,0,entry.frontZ+1.05),
 new THREE.Vector3(entry.x,0,entry.insideBack-1.05)
]);
const squadState={alerted:false,phase:"PATROL",phaseTimer:0,scanClock:0,lostTimer:0,lastKnown:new THREE.Vector3(),flankSide:1,calloutClock:0,retreating:false,retreatCooldown:0,radioClock:0,retreatPoint:null};
function squadCallout(text){
 const label=$("#squadStatus");if(label)label.textContent="RADIO: "+text;
 if(!audioState.muted&&typeof speechSynthesis!=="undefined"&&audioState.context){try{const line=new SpeechSynthesisUtterance(text);line.rate=1.12;line.pitch=.76;line.volume=.36;speechSynthesis.speak(line);}catch(e){}}
 if(!audioState.muted){tone(460,.075,"square",.045);tone(680,.09,"triangle",.04,.09);}
}
function squadAliveCount(){return bots.filter(bot=>bot.userData.alive).length;}
function squadAverageHealth(){const alive=bots.filter(bot=>bot.userData.alive);return alive.length?alive.reduce((sum,bot)=>sum+bot.userData.hp,0)/alive.length:0;}
function beginTacticalRetreat(){if(squadState.retreating)return;squadState.retreating=true;squadState.phase="RETREAT";squadState.phaseTimer=7;const away=new THREE.Vector3(0,0,0).sub(squadState.lastKnown);if(away.lengthSq()<.01)away.set(0,0,1);away.normalize();squadState.retreatPoint=squadState.lastKnown.clone().addScaledVector(away,15);squadCallout("Taking fire! Fall back to cover!");}
function endTacticalRetreat(){squadState.retreating=false;squadState.retreatCooldown=12;squadState.retreatPoint=null;squadCallout("Regroup! Re-form the squad!");}
function createAlertPulse(bot){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.055,6,24),new THREE.MeshBasicMaterial({color:0xff554a,transparent:true,opacity:.9}));
 ring.rotation.x=Math.PI/2;ring.position.set(bot.position.x,.12,bot.position.z);scene.add(ring);
 const start=performance.now();
 const pulse=()=>{if(!ring.parent)return;const t=(performance.now()-start)/620;ring.scale.setScalar(1+t*3.4);ring.material.opacity=Math.max(0,.9-t*.9);if(t>=1){scene.remove(ring);ring.geometry.dispose();ring.material.dispose();}else requestAnimationFrame(pulse);};
 requestAnimationFrame(pulse);
}
function setSquadPhase(phase,duration){
 squadState.phase=phase;squadState.phaseTimer=duration;
 const names={CONTACT:"CONTACT — TARGET SPOTTED",FLANK:"FLANKING — SPLIT LEFT / RIGHT",PUSH:"COORDINATED PUSH",HUNT:"HUNTING LAST KNOWN POSITION",PATROL:"PATROLLING"};
 squadCallout(names[phase]||phase);
}
function updateSquadCommander(dt){
 squadState.scanClock-=dt;
 if(squadState.scanClock>0)return;
 squadState.scanClock=.38;
 let spotter=null;
 for(const bot of bots){
  if(!bot.userData.alive)continue;
  const d=Math.hypot(player.position.x-bot.position.x,player.position.z-bot.position.z);
  if(d>29)continue;
  const los=!blockedByBuilding(new THREE.Vector3(bot.position.x,1.45,bot.position.z),new THREE.Vector3(player.position.x,1.35,player.position.z),.02);
  if(los){spotter=bot;break;}
 }
 if(spotter){
  squadState.lastKnown.copy(player.position);squadState.lostTimer=0;
  if(!squadState.alerted){
   squadState.alerted=true;squadState.flankSide=Math.random()<.5?-1:1;
   setSquadPhase("CONTACT",2.4);createAlertPulse(spotter);
  }
 }else if(squadState.alerted)squadState.lostTimer+=squadState.scanClock;
 if(!squadState.alerted)return;
 const alive=squadAliveCount(),avgHp=squadAverageHealth();
 squadState.retreatCooldown=Math.max(0,squadState.retreatCooldown-squadState.scanClock);
 if(!squadState.retreating&&squadState.retreatCooldown<=0&&alive>0&&alive<=Math.ceil(bots.length*.5)&&avgHp<62)beginTacticalRetreat();
 if(squadState.retreating){squadState.phaseTimer-=squadState.scanClock;if(squadState.phaseTimer<=0||squadState.lostTimer>=5)endTacticalRetreat();return;}
 squadState.phaseTimer-=squadState.scanClock;squadState.radioClock-=squadState.scanClock;
 if(squadState.radioClock<=0){const member=bots.find(bot=>bot.userData.alive);if(member){const lines={POINTMAN:"Point man, enemy contact ahead!",FLANKER:"Flanker moving to the side!",SUPPORT:"Support holding the line!",MARKSMAN:"Marksman, target in sight!"};squadCallout(lines[member.userData.role]);squadState.radioClock=8;}}
 if(squadState.phaseTimer<=0){
  if(squadState.phase==="CONTACT")setSquadPhase("FLANK",3.8);
  else if(squadState.phase==="FLANK")setSquadPhase("PUSH",4.6);
  else if(squadState.phase==="PUSH")setSquadPhase("HUNT",5.5);
  else if(squadState.phase==="HUNT"&&squadState.lostTimer<8)setSquadPhase("FLANK",3.2);
  else if(squadState.lostTimer>=8){squadState.alerted=false;setSquadPhase("PATROL",0);}
 }
}
function getTacticalTarget(bot,playerTarget,playerDist,hasLOS){
 const data=bot.userData;
 data.coverTimer=Math.max(0,data.coverTimer-.016);
 if(data.hp<68&&playerDist<23&&data.coverTimer<=0){
  const eye=new THREE.Vector3(playerTarget.x,1.25,playerTarget.z);
  const safe=tacticalCoverSpots.filter(p=>!getBuildingAt(p.x,p.z))
   .filter(p=>blockedByBuilding(eye,new THREE.Vector3(p.x,1.2,p.z),.03))
   .sort((a,b)=>a.distanceTo(bot.position)-b.distanceTo(bot.position));
  if(safe.length){data.coverTarget=safe[0].clone();data.coverTimer=2.8;}
 }
 if(data.coverTarget){
  if(data.coverTarget.distanceTo(bot.position)<1.05){data.coverTimer=Math.max(data.coverTimer,1.2);return data.coverTarget.clone();}
  if(data.coverTimer>0)return data.coverTarget.clone();
  data.coverTarget=null;
 }
 const known=squadState.alerted?squadState.lastKnown:playerTarget;
 if(squadState.retreating&&squadState.retreatPoint){const slot=(data.botIndex%4)-1.5;const tangentAway=new THREE.Vector3(-(known.z-bot.position.z),0,known.x-bot.position.x).normalize();return squadState.retreatPoint.clone().addScaledVector(tangentAway,slot*2.2);}
 const radial=new THREE.Vector3(bot.position.x-known.x,0,bot.position.z-known.z);
 if(radial.lengthSq()<.01)radial.set(0,0,1);
 radial.normalize();
 const tangent=new THREE.Vector3(-radial.z,0,radial.x);
 const index=data.botIndex||0;
 if(squadState.alerted){
  if(data.role==="FLANKER"&&squadState.phase==="FLANK"){const side=index%2===0?squadState.flankSide:-squadState.flankSide;return known.clone().addScaledVector(tangent,side*10).addScaledVector(radial,1);}
  if(data.role==="MARKSMAN"&&squadState.phase!=="PUSH")return known.clone().addScaledVector(radial,11).addScaledVector(tangent,(index%2?1:-1)*3);
  if(data.role==="SUPPORT"&&squadState.phase==="PUSH")return known.clone().addScaledVector(radial,5).addScaledVector(tangent,-squadState.flankSide*4);
  if(squadState.phase==="CONTACT"){
   const slot=index%4;
   return known.clone().addScaledVector(tangent,(slot-1.5)*2.5).addScaledVector(radial,5.5+(slot%2));
  }
  if(squadState.phase==="FLANK"){
   const side=index%2===0?squadState.flankSide:-squadState.flankSide;
   const flank=known.clone().addScaledVector(tangent,side*(7+(index%3)*1.1)).addScaledVector(radial,1.8+(index%2)*1.4);
   return flank;
  }
  if(squadState.phase==="PUSH"){
   if(index===0)return known.clone().addScaledVector(radial,2.2);
   const side=index%2===0?squadState.flankSide:-squadState.flankSide;
   return known.clone().addScaledVector(tangent,side*(2.8+(index%3))).addScaledVector(radial,1.4);
  }
  const slot=index%4;
  return known.clone().addScaledVector(tangent,(slot-1.5)*2.2).addScaledVector(radial,3.8);
 }
 if(index%3!==0){
  const side=index%2===0?1:-1;
  const flank=playerTarget.clone().addScaledVector(tangent,side*(5.2+(index%4)*.55)).addScaledVector(radial,2.2+(index%3));
  if(!blockedByBuilding(new THREE.Vector3(bot.position.x,1.35,bot.position.z),new THREE.Vector3(flank.x,1.35,flank.z),.02))return flank;
 }
 const squadSlot=index%4;
 return playerTarget.clone().addScaledVector(tangent,(squadSlot-1.5)*2.1).addScaledVector(radial,3.2+(squadSlot%2)*1.2);
}


// --- GALAXY FIRE 1 authenticated multiplayer bridge ---
const onlineState = {
 session:null,user:null,matchId:null,channel:null,queueing:false,queueToken:0,
 movePending:false,lastMoveAt:0,lastServerPosition:null,statePollAt:0,
 remotePlayers:new Map(),lastQueueMessage:"",lastRoundNumber:null
};
const onlineButton=$("#onlineToggle");
const onlineStatus=$("#onlineStatus");
function setOnlineMessage(message){
 if(onlineStatus)onlineStatus.textContent=message;
}
function setOnlineButton(label,disabled=false){
 if(onlineButton){onlineButton.textContent=label;onlineButton.disabled=disabled;}
}
async function getOnlineSession(){
 const {data,error}=await supabase.auth.getSession();
 if(error)throw error;
 onlineState.session=data.session;
 onlineState.user=data.session?.user||null;
 return onlineState.session;
}
async function gatewayAction(action,extra={}){
 const session=await getOnlineSession();
 if(!session?.access_token)throw new Error("Online battle ke liye pehle lobby se login karein. Guest practice offline rahegi.");
 const response=await fetch(SUPABASE_URL+"/functions/v1/gf1-matchmaking-gateway",{
  method:"POST",
  headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},
  body:JSON.stringify({action,...extra})
 });
 let result={};try{result=await response.json();}catch{}
 if(!response.ok)throw new Error(result.error||"Matchmaking service unavailable");
 return result;
}
function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function completeOnlineConnection(){
 const {data:startData,error:startError}=await supabase.rpc("gf1_start_match_if_ready",{p_match_id:onlineState.matchId});
 if(startError)throw startError;
 if(startData?.status!=="live")throw new Error("Server ne match live confirm nahi kiya.");
 await connectOnlineRoom();
 bots.forEach(bot=>{bot.visible=false;bot.userData.healthBar.group.visible=false;});
 onlineState.queueing=false;
 setOnlineButton("ONLINE CONNECTED",true);
 setOnlineMessage(modeKey==="clash_squad"?"CLASH SQUAD 4V4 — LIVE":"BATTLE ROYALE — LIVE");
 $("#message").textContent="ONLINE SERVER CONNECTED — OPERATIVE DEPLOYED";
}
async function startOnlineMatch(){
 if(onlineState.matchId){
  if(onlineState.channel?.state==="joined"){setOnlineMessage("ONLINE MATCH CONNECTED");return;}
  try{
   setOnlineButton("RECONNECTING…",true);setOnlineMessage("RESTORING MATCH CONNECTION…");
   await getOnlineSession();
   await completeOnlineConnection();
  }catch(error){
   setOnlineButton("RETRY MATCH CONNECTION");
   setOnlineMessage("MATCH FOUND — RECONNECT REQUIRED: "+(error?.message||"Connection failed"));
  }
  return;
 }
 if(onlineState.queueing){
  onlineState.queueToken++;
  try{await gatewayAction("queue_leave");}catch{}
  onlineState.queueing=false;setOnlineButton("FIND ONLINE MATCH");setOnlineMessage("MATCHMAKING CANCELLED");return;
 }
 try{
  const session=await getOnlineSession();
  if(!session?.user)throw new Error("Login zaroori hai. Lobby mein LOGIN karein; guest mode offline bots ke liye hai.");
  if(!["lion_island","sunfall","shadowland"].includes(mapKey))throw new Error("Selected map abhi online matchmaking ke liye active nahi. Lion Island, Sunfall ya Shadowland select karein.");
  onlineState.queueing=true;const token=++onlineState.queueToken;
  setOnlineButton("CANCEL SEARCH");setOnlineMessage("SECURE MATCHMAKING — CONNECTING…");
  await gatewayAction("queue_join",{mode:modeKey,map_key:mapKey,region:"asia"});
  if(!onlineState.queueing||token!==onlineState.queueToken){try{await gatewayAction("queue_leave");}catch{}return;}
  while(onlineState.queueing&&token===onlineState.queueToken){
   // Check for a match first: another queued player may already have created it.
   const before=await gatewayAction("queue_status");
   let queue=before.status||{};
   if(queue.status==="matched"&&queue.match_id){
    onlineState.matchId=queue.match_id;
    setOnlineMessage("MATCH FOUND — STARTING SERVER");setOnlineButton("CONNECTING…",true);
    await completeOnlineConnection();
    return;
   }
   const processed=await gatewayAction("process_matchmaking",{mode:modeKey,map_key:mapKey,region:"asia"});
   if(processed.result?.status==="map_unavailable")throw new Error("Selected map online unavailable hai.");
   const status=await gatewayAction("queue_status");
   queue=status.status||{};
   if(queue.status==="matched"&&queue.match_id){
    onlineState.matchId=queue.match_id;
    setOnlineMessage("MATCH FOUND — STARTING SERVER");setOnlineButton("CONNECTING…",true);
    await completeOnlineConnection();
    return;
   }
   const found=processed.result?.players??processed.result?.players_found??queue.players;
   const target=processed.result?.target??(modeKey==="clash_squad"?8:48);
   setOnlineMessage("MATCHMAKING — "+(Number.isFinite(found)?found:0)+" / "+target+" PLAYERS");
   await delay(2500);
  }
 }catch(error){
  onlineState.queueing=false;
  if(!onlineState.matchId){
   try{await gatewayAction("queue_leave");}catch{}
   setOnlineButton("FIND ONLINE MATCH");
  }else{
   setOnlineButton("RETRY MATCH CONNECTION");
  }
  setOnlineMessage("ONLINE ERROR: "+(error?.message||"Connection failed"));
 }
}
function createRemoteOperative(userId){
 const group=new THREE.Group();
 group.userData={userId,targetX:0,targetZ:0,targetYaw:0,health:100};
 scene.add(group);
 attachOperativeVisual(group,"online_opponent");
 onlineState.remotePlayers.set(userId,group);return group;
}
function updateRemotePlayer(payload){
 if(!payload||payload.user_id===onlineState.user?.id||!payload.user_id)return;
 if(Number(payload.health)<=0){
  const eliminated=onlineState.remotePlayers.get(payload.user_id);
  if(eliminated){scene.remove(eliminated);onlineState.remotePlayers.delete(payload.user_id);}
  return;
 }
 let actor=onlineState.remotePlayers.get(payload.user_id);
 if(!actor)actor=createRemoteOperative(payload.user_id);
 const data=actor.userData;
 if(Number.isFinite(Number(payload.x)))data.targetX=Number(payload.x);
 if(Number.isFinite(Number(payload.z)))data.targetZ=Number(payload.z);
 if(Number.isFinite(Number(payload.yaw)))data.targetYaw=Number(payload.yaw);
 if(Number.isFinite(Number(payload.health)))data.health=Number(payload.health);
 if(data.health<=0){scene.remove(actor);onlineState.remotePlayers.delete(payload.user_id);}
}
function applyMatchSnapshot(snapshot){
 const players=snapshot?.players||[];
 for(const remote of players){
  updateRemotePlayer({user_id:remote.user_id,x:remote.x,z:remote.z,health:remote.health});
 }
 const match=snapshot?.match;
 const roundChanged=!!(match&&onlineState.lastRoundNumber!==null&&match.round_number!==onlineState.lastRoundNumber);
 const own=players.find(p=>p.user_id===onlineState.user?.id);
 if(own){
  if(!onlineState.lastServerPosition){
   onlineState.lastServerPosition={x:own.x,z:own.z};player.position.x=own.x;player.position.z=own.z;
  }else if(roundChanged&&modeKey==="clash_squad"&&match?.status==="live"){
   onlineState.lastServerPosition={x:own.x,z:own.z};player.position.x=own.x;player.position.z=own.z;
   health=own.health;gameOver=false;$("#restart").hidden=true;$("#message").textContent="NEW ROUND — DEPLOY";
  }
  if(Number.isFinite(own.health)){health=own.health;updateHud();}
  if(own.health<=0)finishMatch("OPERATIVE ELIMINATED — MATCH OVER");
 }
 if(match?.round_number!==undefined)onlineState.lastRoundNumber=match.round_number;
 if(match?.status==="finished")finishMatch(modeKey==="clash_squad"?"CLASH SQUAD MATCH FINISHED":"BATTLE ROYALE MATCH FINISHED");
 if(match){const score=$("#squadStatus");if(score&&modeKey==="clash_squad")score.textContent="ROUND "+match.round_number+" · "+match.team1_round_wins+" — "+match.team2_round_wins;}
}
async function refreshMatchSnapshot(){
 if(!onlineState.matchId)return;
 const {data,error}=await supabase.rpc("gf1_get_match_state",{p_match_id:onlineState.matchId});
 if(error){setOnlineMessage("SERVER SYNC RETRYING");return;}
 applyMatchSnapshot(data);
}
async function connectOnlineRoom(){
 if(!onlineState.session?.access_token)await getOnlineSession();
 if(!onlineState.session?.access_token)throw new Error("Player session expired. Please sign in again.");
 await supabase.realtime.setAuth(onlineState.session.access_token);
 if(onlineState.channel){try{await supabase.removeChannel(onlineState.channel);}catch{}onlineState.channel=null;}
 const topic="match:"+onlineState.matchId;
 const channel=supabase.channel(topic,{config:{private:true}})
  .on("broadcast",{event:"player_state"},({payload})=>{
   if(payload?.user_id&&payload.user_id!==onlineState.user?.id&&Number.isFinite(Number(payload.yaw))){
    const remote=onlineState.remotePlayers.get(payload.user_id);
    if(remote)remote.userData.targetYaw=Number(payload.yaw);
   }
   refreshMatchSnapshot();
  });
 onlineState.channel=channel;
 await new Promise((resolve,reject)=>{
  let settled=false;
  const timer=setTimeout(()=>{
   if(!settled){settled=true;reject(new Error("Realtime room connection timed out"));}
  },12000);
  channel.subscribe(async status=>{
   if(status==="SUBSCRIBED"&&!settled){
    try{
     await channel.send({type:"broadcast",event:"player_state",payload:{user_id:onlineState.user.id,x:player.position.x,z:player.position.z,yaw}});
     const snapshot=await supabase.rpc("gf1_get_match_state",{p_match_id:onlineState.matchId});
     if(snapshot.error)throw snapshot.error;
     applyMatchSnapshot(snapshot.data);
     settled=true;clearTimeout(timer);resolve();
    }catch(error){settled=true;clearTimeout(timer);reject(error);}
   }else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)&&!settled){
    settled=true;clearTimeout(timer);reject(new Error("Realtime room "+status.toLowerCase()));
   }else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)&&settled){
    setOnlineButton("RECONNECT MATCH");
    setOnlineMessage("MATCH CONNECTION LOST — TAP TO RECONNECT");
   }
  });
 });
}
async function syncOnlineMovement(force=false){
 if(!onlineState.matchId||onlineState.movePending||gameOver)return;
 const now=performance.now();
 if(!force&&now-onlineState.lastMoveAt<180)return;
 if(!force&&onlineState.lastServerPosition&&Math.hypot(player.position.x-onlineState.lastServerPosition.x,player.position.z-onlineState.lastServerPosition.z)<.08)return;
 onlineState.lastMoveAt=now;onlineState.movePending=true;
 try{
  const {data,error}=await supabase.rpc("gf1_submit_battle_action_v2",{
   p_match_id:onlineState.matchId,p_action:"move",p_x:player.position.x,p_z:player.position.z,
   p_target_user_id:null,p_aim_x:null,p_aim_z:null
  });
  if(error)throw error;
  if(data?.self){
   onlineState.lastServerPosition={x:data.self.x,z:data.self.z};
   player.position.x=data.self.x;player.position.z=data.self.z;
   health=data.self.health;updateHud();
   if(onlineState.channel)await onlineState.channel.send({type:"broadcast",event:"player_state",payload:{user_id:onlineState.user.id,x:data.self.x,z:data.self.z,yaw,health:data.self.health}});
  }
 }catch(error){setOnlineMessage("SERVER MOVEMENT SYNC: "+(error?.message||"RETRY"));}
 finally{onlineState.movePending=false;}
}
async function submitOnlineShot(targetId,dir){
 if(!onlineState.matchId||!targetId)return;
 const {data,error}=await supabase.rpc("gf1_submit_battle_action_v2",{
  p_match_id:onlineState.matchId,p_action:"shoot",p_x:null,p_z:null,
  p_target_user_id:targetId,p_aim_x:dir.x,p_aim_z:dir.z
 });
 if(error){setOnlineMessage("SHOT REJECTED: "+error.message);return;}
 if(data?.target&&onlineState.channel){
  await onlineState.channel.send({type:"broadcast",event:"player_state",payload:{user_id:targetId,health:data.target.health}});
 }
 if(data?.target?.eliminated){kills++;playElimination();}
 if(data?.self){health=data.self.health;updateHud();}
 if(data?.round_ended){
  const completedRound=data.match_status==="finished"?data.round_number:data.round_number-1;
  $("#message").textContent="ROUND "+completedRound+" COMPLETE";
  if(data.round_winner)$("#squadStatus").textContent="ROUND "+completedRound+" WINNER: TEAM "+data.round_winner;
 }
 if(data?.match_status==="finished")finishMatch("SERVER CONFIRMED MATCH FINISHED");
 await refreshMatchSnapshot();
}
onlineButton?.addEventListener("click",startOnlineMatch);
getOnlineSession().then(session=>{
 if(session?.user)setOnlineMessage("ACCOUNT READY — ONLINE MATCH AVAILABLE");
 else setOnlineMessage("GUEST PRACTICE — LOGIN FOR ONLINE MATCH");
}).catch(()=>setOnlineMessage("OFFLINE PRACTICE MODE"));

const weapons=[
 {name:"VIPER-7",damage:29,rate:10,mag:30,reload:2.2,reserve:150},
 {name:"NOVA PULSE",damage:33,rate:8.5,mag:28,reload:2.4,reserve:140},
 {name:"THUNDERJAW",damage:18,rate:1.2,mag:8,reload:2.8,reserve:64},
 {name:"RIFT-9",damage:21,rate:14,mag:35,reload:1.9,reserve:175},
 {name:"LONGSTAR",damage:88,rate:.7,mag:5,reload:3.1,reserve:40}
];
let weaponIndex=0,reserve=150,aiming=false,gameOver=false,fireHeld=false,sprinting=false,crouching=false;
const loot=[];
function createLoot(x,z,type="ammo"){
 const color=type==="medkit"?0x48e58e:type==="weapon"?0x62c8f4:0xffc45c;
 const item=new THREE.Group();
 const crate=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,.52),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.16,metalness:.25,roughness:.55}));
 crate.position.y=.28;crate.castShadow=true;item.add(crate);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.66,.08,.56),new THREE.MeshStandardMaterial({color:0x17232b,metalness:.35,roughness:.5}));
 stripe.position.y=.3;item.add(stripe);
 item.position.set(x,0,z);item.userData={type,baseY:0,phase:Math.random()*6};scene.add(item);loot.push(item);return item;
}
// Guaranteed indoor pickups: medkits and ammunition are placed in separate rooms.
[[-14.6,-13.8,"medkit"],[-11.2,-10.7,"ammo"],[12.4,-18.3,"ammo"],[15.8,-15.5,"medkit"],[-18.3,14.7,"ammo"],[19.3,16.8,"medkit"]].forEach(([x,z,type])=>createLoot(x,z,type));

let yaw=0,pitch=.12,health=100,kills=0,ammo=30,reload=false,fireCooldown=0;
const keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space")shoot();if(e.code==="KeyR")reloadGun();});
addEventListener("keyup",e=>keys[e.code]=false);
function updateHud(){
 $("#health").textContent=health;$("#kills").textContent=kills;
 $("#ammo").textContent=ammo+" / "+reserve;
 $("#weaponName").textContent=weapons[weaponIndex].name;
 $("#modeLabel").textContent=modeKey.replace("_"," ").toUpperCase();
}
function finishMatch(message){gameOver=true;fireHeld=false;$("#message").textContent=message;$("#restart").hidden=false;}
function switchWeapon(){if(reload)return;weaponIndex=(weaponIndex+1)%weapons.length;ammo=weapons[weaponIndex].mag;reserve=weapons[weaponIndex].reserve;updateHud();}
function shoot(){
 if(insertion.active||gameOver||reload||ammo<=0||fireCooldown>0)return;
 const weapon=weapons[weaponIndex];
 ammo--;fireCooldown=onlineState.matchId?Math.max(1/weapon.rate,.46):1/weapon.rate;updateHud();playGunshot();
 const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,"YXZ"));
 const origin=new THREE.Vector3().copy(player.position).add(new THREE.Vector3(0,1.65,0));
 raycaster.set(origin,dir);
 muzzle.visible=true;gun.position.z=-.76;rigRecoil=.12;setTimeout(()=>{muzzle.visible=false;},65);
 const targets=onlineState.matchId?[...onlineState.remotePlayers.values()]:bots.filter(b=>b.userData.alive);
 const hit=raycaster.intersectObjects(targets,true)[0];
 // A building wall blocks a shot even when an enemy mesh is behind it.
 const firstTarget=hit?hit.point:origin.clone().addScaledVector(dir,48);
 const wallBlocked=blockedByBuilding(origin,firstTarget,.015);
 const validHit=wallBlocked?null:hit;
 const tracerEnd=validHit?validHit.point:origin.clone().addScaledVector(dir,wallBlocked?Math.max(2,origin.distanceTo(firstTarget)-.2):48);
 if(validHit){impactFlash.position.copy(validHit.point);impactFlash.visible=true;impactFlash.scale.setScalar(.65+Math.random()*.5);setTimeout(()=>{impactFlash.visible=false;},85);}
 const tracerGeometry=new THREE.BufferGeometry().setFromPoints([origin,tracerEnd]);
 const tracer=new THREE.Line(tracerGeometry,new THREE.LineBasicMaterial({color:0xffd17a,transparent:true,opacity:.9}));scene.add(tracer);
 setTimeout(()=>{scene.remove(tracer);tracerGeometry.dispose();},75);
 if(validHit){
  let obj=validHit.object;while(obj.parent&&obj.parent!==scene)obj=obj.parent;
  if(onlineState.matchId){const targetId=obj.userData.userId;if(targetId){const aimLength=Math.max(.001,Math.hypot(dir.x,dir.z));submitOnlineShot(targetId,{x:dir.x/aimLength,y:0,z:dir.z/aimLength});}return;}
  obj.userData.hp=Math.max(0,obj.userData.hp-weapon.damage);
  obj.userData.healthBar.fill.scale.x=Math.max(.001,obj.userData.hp/100);
  obj.userData.healthBar.fill.position.x=-.525*(1-obj.userData.hp/100);
  obj.userData.healthBar.fill.material.color.setHex(obj.userData.hp<=30?0xff554d:0x52e58c);
  const crosshair=$("#crosshair");crosshair.style.filter="drop-shadow(0 0 5px #ffcf62)";setTimeout(()=>{crosshair.style.filter="";},110);
  if(obj.userData.hp<=0){
   obj.userData.alive=false;scene.remove(obj);scene.remove(obj.userData.healthBar.group);kills++;playElimination();updateHud();
   createLoot(obj.position.x,obj.position.z,"ammo");
   if(kills===bots.length)finishMatch("AREA CLEAR — ALL HOSTILES ELIMINATED");
  }
 }
}
function reloadGun(){
 const weapon=weapons[weaponIndex];if(reload||ammo===weapon.mag||reserve<=0||gameOver)return;
 reload=true;reloadProgress=0;reloadDuration=weapon.reload;playReload();$("#message").textContent="RELOADING…";
 setTimeout(()=>{const loaded=Math.min(weapon.mag-ammo,reserve);ammo+=loaded;reserve-=loaded;reload=false;reloadProgress=0;magazine.position.y=1.34;magazine.visible=true;gun.position.y=1.55;$("#message").textContent="";updateHud();},weapon.reload*1000);
}
$("#fire").addEventListener("pointerdown",e=>{e.preventDefault();fireHeld=true;shoot();});
$("#fire").addEventListener("pointerup",()=>fireHeld=false);
$("#fire").addEventListener("pointercancel",()=>fireHeld=false);
$("#fire").addEventListener("pointerleave",()=>fireHeld=false);
$("#reload").addEventListener("pointerdown",e=>{e.preventDefault();reloadGun();});
$("#soundToggle").addEventListener("pointerdown",e=>{e.preventDefault();toggleGameAudio();});
$("#weapon").addEventListener("pointerdown",e=>{e.preventDefault();switchWeapon();});
$("#aim").addEventListener("pointerdown",e=>{e.preventDefault();aiming=!aiming;$("#aim").textContent=aiming?"HIP":"AIM";camera.fov=aiming?43:68;camera.updateProjectionMatrix();});
$("#sprint").addEventListener("pointerdown",e=>{e.preventDefault();sprinting=!sprinting;$("#sprint").textContent=sprinting?"RUN":"WALK";});
$("#crouch").addEventListener("pointerdown",e=>{e.preventDefault();crouching=!crouching;$("#crouch").textContent=crouching?"STAND":"CROUCH";});
$("#restart").addEventListener("click",()=>location.reload());
let joy=null,joyVec={x:0,y:0};
const stick=$("#stick"),base=$("#joy");
base.addEventListener("pointerdown",e=>{base.setPointerCapture(e.pointerId);joy=e.pointerId;moveJoy(e);});
base.addEventListener("pointermove",e=>{if(e.pointerId===joy)moveJoy(e);});
function moveJoy(e){const r=base.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,len/48);joyVec={x:dx/len*scale,y:dy/len*scale};stick.style.transform='translate('+joyVec.x*34+'px,'+joyVec.y*34+'px)';}
function stopJoy(e){if(e.pointerId===joy){joy=null;joyVec={x:0,y:0};stick.style.transform='translate(0,0)';}}
base.addEventListener("pointerup",stopJoy);base.addEventListener("pointercancel",stopJoy);
let lookPointer=null,lastX=0,lastY=0;
canvas.addEventListener("pointerdown",e=>{lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{if(lookPointer!==e.pointerId)return;yaw-=(e.clientX-lastX)*.004;pitch=Math.max(-.35,Math.min(.6,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener("pointerup",e=>{if(e.pointerId===lookPointer)lookPointer=null;});
const clock=new THREE.Clock();
let locomotionPhase=0,rigRecoil=0;
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),lowPowerDevice?.1:.05);fireCooldown=Math.max(0,fireCooldown-dt);
 if(insertion.active){
  updateInsertion(dt);
  const insertTarget=new THREE.Vector3(player.position.x,player.position.y+2.1,player.position.z);
  const insertOffset=new THREE.Vector3(Math.sin(yaw)*9,7+pitch*2,Math.cos(yaw)*9);
  camera.position.lerp(insertTarget.clone().add(insertOffset),.075);camera.lookAt(insertTarget);
  renderer.render(scene,camera);return;
 }
 if(!onlineState.matchId)updateSquadCommander(dt);
 if(fireHeld&&fireCooldown<=0)shoot();
 rigRecoil=Math.max(0,rigRecoil-dt*5.5);
 gun.position.z=THREE.MathUtils.lerp(gun.position.z,-.55,.22);
 operativeRig.rotation.x=THREE.MathUtils.lerp(operativeRig.rotation.x,(aiming?-.025:0)-rigRecoil,.28);
 if(reload){
  reloadProgress=Math.min(1,reloadProgress+dt/Math.max(.1,reloadDuration));
  const phase=reloadProgress;
  magazine.visible=phase<.82;
  magazine.position.y=1.34-(phase>.18&&phase<.72?.42*Math.sin(Math.PI*(phase-.18)/.54):0);
  gun.position.y=1.55+(phase>.2&&phase<.78?.12:0);
 }
 if(onlineState.matchId){
  if(!gameOver)syncOnlineMovement();
  if(performance.now()-onlineState.statePollAt>1100){onlineState.statePollAt=performance.now();refreshMatchSnapshot();}
  onlineState.remotePlayers.forEach(actor=>{
   const moving=Math.hypot(actor.userData.targetX-actor.position.x,actor.userData.targetZ-actor.position.z)>.035;
   actor.position.x=THREE.MathUtils.lerp(actor.position.x,actor.userData.targetX,.28);
   actor.position.z=THREE.MathUtils.lerp(actor.position.z,actor.userData.targetZ,.28);
   actor.rotation.y=actor.userData.targetYaw;
   updateOperativeVisual(actor,moving?"GF1_Run":"GF1_Idle_Breathing",dt);
  });
 }
 if(gameOver){renderer.render(scene,camera);return;}
 const forward=(keys.KeyW||keys.ArrowUp?-1:0)+(keys.KeyS||keys.ArrowDown?1:0)+joyVec.y;
 const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joyVec.x;
 const localSpeed=crouching?3.2:((keys.ShiftLeft||sprinting)?9:6);
 const speed=onlineState.matchId?Math.min(localSpeed,7):localSpeed;
 const move=new THREE.Vector3(side,0,forward);
 if(move.length()>1)move.normalize();
 move.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
 // Resolve movement against building wall AABBs, one axis at a time, so players
 // can enter through the doorway but cannot walk through solid walls.
 moveActorWithCollision(player,move.x*speed*dt,move.z*speed*dt,.42);
 // Snap the operative to the shallow entry steps and raised interior floor.
 let floorY=0;
 for(const entry of buildingEntrances){
  const localX=Math.abs(player.position.x-entry.x),frontDelta=player.position.z-entry.frontZ;
  if(localX<entry.halfWidth&&frontDelta>=-.15&&frontDelta<=1.2){floorY=Math.max(floorY,.18*(1-THREE.MathUtils.clamp(frontDelta,0,1.2)/1.2));}
  if(localX<entry.insideHalfWidth&&player.position.z<entry.frontZ-.15&&player.position.z>entry.insideBack+.35)floorY=Math.max(floorY,.18);
 }
 player.position.y=THREE.MathUtils.lerp(player.position.y,floorY,.55);
 player.rotation.y=yaw;
 locomotionPhase+=dt*(crouching?7:((keys.ShiftLeft||sprinting)?13:9));
 const moving=move.length()>.08;
 if(moving){audioState.stepClock+=dt;const stepInterval=crouching?.62:sprinting||keys.ShiftLeft?.29:.43;if(audioState.stepClock>=stepInterval){audioState.stepClock=0;playFootstep(crouching);}}else audioState.stepClock=0;
 const stride=moving?Math.sin(locomotionPhase):0;
 updateOperativeVisual(operativeRig,moving?"GF1_Run":aiming?"GF1_Aim":"GF1_Idle_Breathing",dt);
 operativeRig.position.y=(moving?Math.abs(Math.sin(locomotionPhase*2))*.045:Math.sin(performance.now()*.0018)*.018)-(crouching?.28:0);
 operativeRig.rotation.z=THREE.MathUtils.lerp(operativeRig.rotation.z,moving?-side*.035:0,.12);
 operativeRig.rotation.x=THREE.MathUtils.lerp(operativeRig.rotation.x,aiming?-.025:0,.12);
 if(!onlineState.matchId)bots.forEach(bot=>{
  if(!bot.userData.alive)return;
  const data=bot.userData;
  const playerDx=player.position.x-bot.position.x,playerDz=player.position.z-bot.position.z;
  const playerDist=Math.max(.001,Math.hypot(playerDx,playerDz));
  const hasLineOfSight=!blockedByBuilding(new THREE.Vector3(bot.position.x,1.45,bot.position.z),new THREE.Vector3(player.position.x,1.35,player.position.z),.02);
  const tactical=getTacticalTarget(bot,player.position,playerDist,hasLineOfSight);
  const waypoint=getEnemyWaypoint(bot,tactical);
  const dx=waypoint.x-bot.position.x,dz=waypoint.z-bot.position.z,dist=Math.max(.001,Math.hypot(dx,dz));
  bot.rotation.y=Math.atan2(playerDx,playerDz);
  const bar=data.healthBar.group;bar.position.set(bot.position.x,2.75,bot.position.z);bar.quaternion.copy(camera.quaternion);
  data.phase+=dt;data.attackCooldown-=dt;
  let forward=0,sideStep=0;
  if(dist>.9){forward=1;sideStep=Math.sin(data.phase*1.35)*.11;}
  else if(playerDist>3.2){forward=.08;sideStep=data.strafe*.32*Math.sin(data.phase*1.8);}
  else{forward=-.12;sideStep=data.strafe*.24;}
  const stepX=(dx/dist*forward+Math.cos(bot.rotation.y)*sideStep)*dt*2.1;
  const stepZ=(dz/dist*forward-Math.sin(bot.rotation.y)*sideStep)*dt*2.1;
  moveActorWithCollision(bot,stepX,stepZ,.34);
   updateOperativeVisual(bot,forward!==0?"GF1_Run":data.attackWindup>0?"GF1_Aim":"GF1_Idle_Breathing",dt);
  if(data.attackWindup>0){
   data.attackWindup-=dt;
   if(data.attackWindup<=0&&playerDist<24&&hasLineOfSight){
    createEnemyTracer(bot);playEnemyShot();
    const rangeDamage=playerDist<7?7:playerDist<14?5:3;
    health=Math.max(0,health-(modeKey==="clash_squad"?rangeDamage+1:rangeDamage));playHit();updateHud();
    const flash=$("#message");flash.textContent="UNDER FIRE — TAKE COVER";
    if(health===0)finishMatch("OPERATIVE DOWN — RESTART TO TRY AGAIN");
   }
  }else if(!squadState.retreating&&playerDist<(data.role==="MARKSMAN"?30:22)&&hasLineOfSight&&data.attackCooldown<=0){
   data.attackWindup=data.role==="MARKSMAN"?.82:.62;data.attackCooldown=(data.role==="SUPPORT"?1.65:data.role==="MARKSMAN"?2.8:2.1)+Math.random()*.9;
  }
 });
 for(let i=loot.length-1;i>=0;i--){
  const item=loot[i];item.position.y=.08+Math.sin(performance.now()*.002+item.userData.phase)*.07;item.rotation.y+=dt*.65;
  if(item.position.distanceTo(player.position)<2){
   const type=item.userData.type;scene.remove(item);loot.splice(i,1);
   if(type==="medkit"){health=Math.min(100,health+35);$("#message").textContent="MEDKIT COLLECTED +35 HP";}
   else if(type==="weapon"){ammo=Math.min(weapons[weaponIndex].mag,ammo+12);reserve+=30;$("#message").textContent="WEAPON CACHE +12 AMMO / +30 RESERVE";}
   else{reserve+=35;$("#message").textContent="AMMO COLLECTED +35 RESERVE";}
   updateHud();
  }
 }
 const forwardDistance=aiming?5.2:4.0;
 const target=new THREE.Vector3(
  player.position.x+Math.sin(yaw)*forwardDistance,
  player.position.y+(crouching?1.35:1.7),
  player.position.z-Math.cos(yaw)*forwardDistance
 );
 const distance=aiming?7:14;
 const offset=new THREE.Vector3(-Math.sin(yaw)*distance,aiming?2.5:4.2+pitch*1.5,Math.cos(yaw)*distance);
 camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target);
 renderer.render(scene,camera);
}
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
$("#mapLabel").textContent=mapKey.replace("_"," ").toUpperCase();
updateHud();animate();
