import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/libs/meshopt_decoder.module.js";

const host = document.querySelector(".hero");
if (host && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const canvas = document.createElement("canvas");
  canvas.className = "world-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b2634, 0.027);
  const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 180);
  camera.position.set(0, 7.4, 17);
  camera.lookAt(0, 2.1, 0);

  scene.add(new THREE.HemisphereLight(0x9be8ff, 0x17221f, 2.0));
  const key = new THREE.DirectionalLight(0xffd59a, 3.2);
  key.position.set(-8, 15, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0x36d9ff, 35, 45);
  rim.position.set(7, 5, -4);
  scene.add(rim);

  const mat = (color, roughness = 0.82, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const oceanMat = new THREE.MeshStandardMaterial({ color: 0x0c5063, roughness: 0.35, metalness: 0.28, transparent: true, opacity: 0.92 });
  const islandMat = mat(0x314b3d);
  const rockMat = mat(0x263943);
  const sandMat = mat(0x9a8159);
  const structureMat = mat(0x354b54, 0.66, 0.35);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x48dff2, transparent: true, opacity: 0.72 });

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), oceanMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1.2;
  scene.add(sea);

  // Original procedural island: layered landform, beach shelf and rocky escarpment.
  const island = new THREE.Group();
  scene.add(island);
  const land = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 12.4, 2.8, 10, 3), islandMat);
  land.position.set(0, -0.15, -1.5);
  land.scale.set(1.28, 1, 0.86);
  island.add(land);
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.8, 0.5, 12), sandMat);
  beach.position.set(0, -1.2, -1.5);
  beach.scale.set(1.3, 1, 0.9);
  island.add(beach);
  for (let i = 0; i < 9; i++) {
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(2.7 + (i % 3) * 0.5, 4.2 + (i % 4) * 0.7, 5), rockMat);
    const a = i / 9 * Math.PI * 2;
    cliff.position.set(Math.cos(a) * 9.5, 0.7, -1.5 + Math.sin(a) * 7.1);
    cliff.rotation.y = a;
    island.add(cliff);
  }

  // Ridge line and distant volcanic silhouettes.
  for (let i = 0; i < 7; i++) {
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(4.4 + (i % 2), 7 + (i % 3) * 1.7, 6), mat(i % 2 ? 0x243b43 : 0x30454a));
    mountain.position.set(-22 + i * 7.3, 1.1, -19 - (i % 3) * 3);
    mountain.rotation.y = i * 0.7;
    scene.add(mountain);
  }

  // Small original outpost structures with lit windows.
  const outpost = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const w = 1.8 + (i % 2) * 0.8, h = 1.8 + (i % 3) * 0.45;
    const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.7), structureMat);
    building.position.set(-6.2 + i * 4.1, h / 2 - 0.7, -5.8 - (i % 2) * 1.8);
    outpost.add(building);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.18, 1.95), mat(0x172b36, 0.45, 0.55));
    roof.position.set(building.position.x, h + 0.2 - 0.7, building.position.z);
    outpost.add(roof);
    const windowMat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x69e7ff : 0xffc66f });
    for (let j = 0; j < 2; j++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.48), windowMat);
      win.position.set(building.position.x - 0.42 + j * 0.84, 0.65, building.position.z + 0.86);
      outpost.add(win);
    }
  }
  scene.add(outpost);

  // Palm silhouettes frame the battlefield.
  const palms = new THREE.Group();
  const trunkMat = mat(0x604a32), leafMat = mat(0x1d604d);
  for (const x of [-13, -10.5, 11.5, 14]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 5.3, 6), trunkMat);
    trunk.position.set(x, 1.2, -3.2 + Math.abs(x) * 0.15);
    trunk.rotation.z = x < 0 ? -0.12 : 0.12;
    palms.add(trunk);
    for (let j = 0; j < 7; j++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.34, 3.4, 5), leafMat);
      const angle = j / 7 * Math.PI * 2;
      leaf.position.set(x + Math.cos(angle) * 1.15, 4.1 + Math.sin(j) * 0.22, trunk.position.z + Math.sin(angle) * 1.15);
      leaf.rotation.z = Math.cos(angle) * 0.9;
      leaf.rotation.x = Math.sin(angle) * 0.55;
      palms.add(leaf);
    }
  }
  scene.add(palms);

  // Holographic deployment ring and rotating beacon.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.035, 8, 100), glowMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.12, 2.6);
  scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.018, 6, 100), new THREE.MeshBasicMaterial({ color: 0xe5b65c, transparent: true, opacity: 0.65 }));
  ring2.rotation.x = Math.PI / 2;
  ring2.position.set(0, 0.08, 2.6);
  scene.add(ring2);

  // Animated orbital scan beam and a small original dropship flyover.
  const scanBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 2.8, 15, 24, 1, true),
    new THREE.MeshBasicMaterial({color:0x54dff5,transparent:true,opacity:0.075,side:THREE.DoubleSide,depthWrite:false})
  );
  scanBeam.position.set(-8,6,-4);
  scanBeam.rotation.z=.16;
  scene.add(scanBeam);
  const dropship = new THREE.Group();
  const shipHull = new THREE.Mesh(new THREE.CapsuleGeometry(.34,2.2,4,8),mat(0x263d4c,.48,.62));
  shipHull.rotation.z=Math.PI/2;dropship.add(shipHull);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8,.12,.72),mat(0x526875,.5,.55));
  dropship.add(wing);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),new THREE.MeshStandardMaterial({color:0x3ce4fa,emissive:0x0b7185,metalness:.6,roughness:.2}));
  cockpit.position.set(0,.08,.42);cockpit.scale.set(1,.65,1);dropship.add(cockpit);
  const engineMat = new THREE.MeshBasicMaterial({color:0x55eaff});
  for(const x of [-1.35,1.35]){
    const engine = new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),engineMat);
    engine.position.set(x,-.04,-.3);dropship.add(engine);
  }
  dropship.position.set(-19,8,-12);dropship.scale.setScalar(.72);scene.add(dropship);

  const beacon = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 5.4, 8), structureMat);
  pole.position.y = 2.7;
  beacon.add(pole);
  const beaconLight = new THREE.PointLight(0x55eaff, 24, 18);
  beaconLight.position.y = 5.3;
  beacon.add(beaconLight);
  beacon.position.set(8.2, -0.8, -7);
  scene.add(beacon);


  // Original GALAXY FIRE 1 field operative — procedural, articulated hero mesh.
  const operative = new THREE.Group();
  operative.position.set(0, -0.15, 6.1);
  operative.scale.setScalar(1.18);
  scene.add(operative);
  // Load the standalone original GLB when it is present; keep the procedural
  // operative as a safe fallback so a missing asset never blanks the lobby.
  const operativeLoader = new GLTFLoader();
  operativeLoader.setMeshoptDecoder(MeshoptDecoder);
  let operativeMixer = null;
  let operativeActions = {};
  let activeOperativeAction = null;
  let operativeWeapon = null;
  const operativeClock = new THREE.Clock();
  const operativeAnimationAliases = {
    GF1_Idle_Breathing: "Rifle idle (low ready)",
    GF1_Run: "Rifle run",
    GF1_Aim: "Rifle aim idle"
  };
  window.addEventListener("gf1-operative-animation", (event) => {
    const requested = event.detail?.animation;
    const next = operativeActions[requested] || operativeActions[operativeAnimationAliases[requested]];
    if (!next || next === activeOperativeAction) return;
    next.reset().fadeIn(0.18).play();
    activeOperativeAction?.fadeOut(0.18);
    activeOperativeAction = next;
  });
  const onOperativeLoaded = ([gltf, rifleGltf]) => {
    const model = gltf.scene;
    model.name = "GF1_Open_Face_Soldier";
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.sub(center);
    model.position.y += size.y / 2;
    model.scale.setScalar(1.78 / Math.max(size.y, 0.001));
    model.position.x = 0;
    model.position.z = 6.1;
    model.position.y -= 0.15;
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    // The rifle is a separate original GLB. Its authored origin is the firing-hand grip.
    const weaponSocket = model.getObjectByName("WeaponR");
    if (weaponSocket && rifleGltf?.scene) {
      operativeWeapon = rifleGltf.scene;
      operativeWeapon.name = "GF1_Open_Face_Soldier_Rifle";
      weaponSocket.add(operativeWeapon);
    } else {
      console.warn("GALAXY FIRE 1 rifle socket or rifle prop missing; loading the soldier without its rifle.");
    }

    scene.add(model);
    operativeMixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) operativeActions[clip.name] = operativeMixer.clipAction(clip);
    activeOperativeAction =
      operativeActions["Rifle idle (low ready)"] ||
      operativeActions.Idle ||
      Object.values(operativeActions)[0] ||
      null;
    activeOperativeAction?.play();
    operative.visible = false;
    const skinnedMesh = model.getObjectByProperty("type", "SkinnedMesh");
    let meshCount = 0, textureCount = 0;
    const textures = new Set();
    model.traverse((node) => {
      if (!node.isMesh) return;
      meshCount++;
      for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
        if (!material) continue;
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    textureCount = textures.size;
    window.dispatchEvent(new CustomEvent("gf1-operative-glb-loaded", {
      detail: {
        model: model.name,
        animations: Object.keys(operativeActions),
        skeleton: skinnedMesh?.skeleton?.bones?.length || 0,
        meshCount,
        textureCount,
        weaponSocketFound: !!weaponSocket,
        weaponLoaded: !!operativeWeapon
      }
    }));
  };
  const loadOperativeAsset = () => {
    Promise.all([
      operativeLoader.loadAsync("./assets/gf1_open_face_soldier.glb"),
      operativeLoader.loadAsync("./assets/gf1_open_face_soldier_rifle.glb")
    ]).then(onOperativeLoaded).catch((error) => {
      console.warn("GALAXY FIRE 1 open-face soldier asset failed; using procedural fallback.", error);
    });
  };
  loadOperativeAsset();
  const armor = mat(0x273744, 0.48, 0.58);
  const armorDark = mat(0x101d28, 0.52, 0.5);
  const fabric = mat(0x394a50, 0.95, 0.02);
  const trim = mat(0xb58b49, 0.42, 0.65);
  const cyan = new THREE.MeshStandardMaterial({color:0x43d9ee, emissive:0x0c8198, emissiveIntensity:1.4, metalness:0.5, roughness:0.28});
  const visor = new THREE.MeshStandardMaterial({color:0x07121b, metalness:0.9, roughness:0.12, emissive:0x092b38, emissiveIntensity:0.5});
  const rubber = mat(0x10171b, 0.96, 0.02);
  const skin = mat(0x8b684e, 0.9, 0);
  const gold = mat(0xd2a34e, 0.42, 0.7);
  const add = (parent, geometry, material, p, s, rot) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...p);
    if (s) mesh.scale.set(...s);
    if (rot) mesh.rotation.set(...rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const capsule = (r, len, material, p, s) => add(operative, new THREE.CapsuleGeometry(r, len, 5, 10), material, p, s);
  // Boots and segmented legs.
  const leftLeg = new THREE.Group(); leftLeg.position.set(-0.34, 1.38, 0); operative.add(leftLeg);
  const rightLeg = new THREE.Group(); rightLeg.position.set(0.34, 1.38, 0); operative.add(rightLeg);
  for (const [leg, side] of [[leftLeg,-1],[rightLeg,1]]) {
    add(leg,new THREE.CapsuleGeometry(0.245,0.78,5,10),fabric,[0,-0.45,0],[1,1,1]);
    add(leg,new THREE.CapsuleGeometry(0.19,0.48,4,10),armor,[0,-0.95,0.015]);
    add(leg,new THREE.BoxGeometry(0.48,0.25,0.78),rubber,[0,-1.32,0.16]);
    add(leg,new THREE.BoxGeometry(0.46,0.12,0.82),armorDark,[0,-1.43,0.14]);
    add(leg,new THREE.SphereGeometry(0.28,12,10),armor,[0,-0.72,0.22],[1,0.72,0.45]);
    add(leg,new THREE.BoxGeometry(0.43,0.12,0.12),trim,[0,-0.73,0.43]);
    add(leg,new THREE.BoxGeometry(0.16,0.34,0.18),armorDark,[side*0.17,-0.32,0.18]);
  }
  // Pelvis, belt, thigh pouches and armored torso.
  add(operative,new THREE.CapsuleGeometry(0.48,0.38,5,12),fabric,[0,1.55,0]);
  add(operative,new THREE.BoxGeometry(1.05,0.18,0.66),armorDark,[0,1.63,0.04]);
  add(operative,new THREE.BoxGeometry(1.16,0.12,0.72),trim,[0,1.72,0.04]);
  for (const x of [-0.58,0.58]) {
    add(operative,new THREE.BoxGeometry(0.3,0.46,0.32),armorDark,[x,1.55,0.12]);
    add(operative,new THREE.BoxGeometry(0.24,0.28,0.34),fabric,[x,1.55,0.3]);
    add(operative,new THREE.BoxGeometry(0.18,0.06,0.04),gold,[x,1.73,0.48]);
  }
  capsule(0.56,1.0, fabric,[0,2.55,0]);
  add(operative,new THREE.BoxGeometry(1.24,1.22,0.48),armor,[0,2.58,0.22],[1,1,0.72]);
  add(operative,new THREE.BoxGeometry(0.98,0.68,0.16),armorDark,[0,2.72,0.42]);
  add(operative,new THREE.BoxGeometry(0.82,0.11,0.08),trim,[0,3.08,0.52]);
  add(operative,new THREE.BoxGeometry(0.72,0.42,0.1),fabric,[0,2.49,0.51]);
  // Chest rig, radio, ammo magazines and luminous unit insignia.
  for (let i=0;i<3;i++) {
    add(operative,new THREE.BoxGeometry(0.18,0.34,0.14),armorDark,[-0.34+i*0.34,2.63,0.57]);
    add(operative,new THREE.BoxGeometry(0.1,0.06,0.04),gold,[-0.34+i*0.34,2.76,0.66]);
  }
  add(operative,new THREE.BoxGeometry(0.2,0.32,0.12),armorDark,[0.46,2.96,0.48]);
  add(operative,new THREE.BoxGeometry(0.12,0.08,0.04),cyan,[0.46,3.02,0.56]);
  add(operative,new THREE.CircleGeometry(0.13,6),gold,[0,2.37,0.58],[1,1,1]);
  add(operative,new THREE.CircleGeometry(0.075,6),cyan,[0,2.37,0.595],[1,1,1]);
  // Backpack and shoulder armor.
  add(operative,new THREE.BoxGeometry(0.72,0.96,0.38),armorDark,[0,2.7,-0.39]);
  add(operative,new THREE.BoxGeometry(0.55,0.5,0.18),armor,[0,2.78,-0.62]);
  add(operative,new THREE.CylinderGeometry(0.1,0.1,0.76,8),trim,[0.52,2.95,-0.4],[1,1,1],[0,0,Math.PI/2]);
  // Head, neck, helmet shell, brow, face shield and respirator.
  add(operative,new THREE.CylinderGeometry(0.18,0.2,0.3,10),rubber,[0,3.35,0.02]);
  add(operative,new THREE.SphereGeometry(0.39,16,14),skin,[0,3.78,0.05],[0.9,1.05,0.82]);
  add(operative,new THREE.SphereGeometry(0.44,16,12),armorDark,[0,3.96,0.02],[1.12,0.82,1.02]);
  add(operative,new THREE.BoxGeometry(0.78,0.16,0.7),armor,[0,4.12,0.03]);
  add(operative,new THREE.BoxGeometry(0.68,0.24,0.1),visor,[0,3.86,0.39]);
  add(operative,new THREE.BoxGeometry(0.56,0.1,0.08),cyan,[0,3.86,0.45]);
  add(operative,new THREE.BoxGeometry(0.38,0.2,0.2),rubber,[0,3.59,0.35]);
  add(operative,new THREE.BoxGeometry(0.12,0.12,0.08),trim,[-0.17,3.59,0.46]);
  add(operative,new THREE.BoxGeometry(0.12,0.12,0.08),trim,[0.17,3.59,0.46]);
  // Shoulder and arm assemblies with independent idle sway.
  const leftArm = new THREE.Group(); leftArm.position.set(-0.78,3.03,0.03); operative.add(leftArm);
  const rightArm = new THREE.Group(); rightArm.position.set(0.78,3.03,0.03); operative.add(rightArm);
  for (const [arm,side] of [[leftArm,-1],[rightArm,1]]) {
    add(arm,new THREE.SphereGeometry(0.32,12,10),armor,[0,0,0],[1,1,0.92]);
    add(arm,new THREE.CapsuleGeometry(0.2,0.55,5,9),fabric,[side*0.02,-0.48,0.02]);
    add(arm,new THREE.BoxGeometry(0.44,0.3,0.38),armor,[side*0.02,-0.14,0.08]);
    add(arm,new THREE.BoxGeometry(0.3,0.34,0.28),armorDark,[side*0.02,-0.87,0.08]);
    add(arm,new THREE.CapsuleGeometry(0.17,0.28,4,8),rubber,[side*0.02,-1.08,0.11]);
    add(arm,new THREE.BoxGeometry(0.16,0.13,0.1),cyan,[side*0.02,-0.44,0.23]);
  }
  // Original compact carbine held across the chest (visual prop, not functional weapon code).
  const rifle = new THREE.Group(); rifle.position.set(0.48,2.47,0.78); rifle.rotation.z=-0.18; rifle.rotation.y=-0.12; operative.add(rifle);
  add(rifle,new THREE.BoxGeometry(1.38,0.16,0.18),armorDark,[0.16,0,0]);
  add(rifle,new THREE.BoxGeometry(0.58,0.22,0.22),armor,[0.05,0.02,0.02]);
  add(rifle,new THREE.CylinderGeometry(0.045,0.045,0.92,8),rubber,[0.9,0,0],[1,1,1],[0,0,Math.PI/2]);
  add(rifle,new THREE.BoxGeometry(0.2,0.36,0.14),armorDark,[-0.2,-0.2,0]);
  add(rifle,new THREE.BoxGeometry(0.24,0.28,0.2),fabric,[-0.45,0.02,0]);
  add(rifle,new THREE.BoxGeometry(0.28,0.08,0.14),cyan,[0.1,0.14,0.02]);
  // Shoulder-mounted squad beacon.
  add(operative,new THREE.CylinderGeometry(0.11,0.11,0.3,8),armorDark,[-0.83,3.16,-0.02]);
  add(operative,new THREE.SphereGeometry(0.1,10,8),cyan,[-0.83,3.34,-0.02]);


  const mapThemes = {
    lion_island: { fog:0x0b2634, sea:0x0c5063, land:0x314b3d, sand:0x9a8159, glow:0x48dff2, rim:0x36d9ff },
    sunfall: { fog:0x39251c, sea:0x754b35, land:0x75603f, sand:0xc49b5d, glow:0xffbd68, rim:0xff8b48 },
    shadowland: { fog:0x17152c, sea:0x252342, land:0x303444, sand:0x665b70, glow:0xa68aff, rim:0x9272ff }
  };
  function applyMapTheme(name) {
    const t = mapThemes[name] || mapThemes.lion_island;
    scene.fog.color.setHex(t.fog);
    oceanMat.color.setHex(t.sea);
    islandMat.color.setHex(t.land);
    sandMat.color.setHex(t.sand);
    glowMat.color.setHex(t.glow);
    rim.color.setHex(t.rim);
    document.documentElement.dataset.activeMap = name;
  }
  window.addEventListener("gf1-map-change", event => applyMapTheme(event.detail?.map));
  applyMapTheme("lion_island");

  const particles = new THREE.BufferGeometry();
  const points = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    points[i * 3] = (Math.random() - 0.5) * 48;
    points[i * 3 + 1] = Math.random() * 13 - 1;
    points[i * 3 + 2] = (Math.random() - 0.5) * 38 - 4;
  }
  particles.setAttribute("position", new THREE.BufferAttribute(points, 3));
  const dust = new THREE.Points(particles, new THREE.PointsMaterial({ color: 0x8deaff, size: 0.075, transparent: true, opacity: 0.72 }));
  scene.add(dust);

  let frame = 0;
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  resize.observe(host);
  const tick = () => {
    const delta = Math.min(operativeClock.getDelta(), 0.05);
    operativeMixer?.update(delta);
    frame += 0.0035;
    operative.rotation.y = Math.sin(frame * 0.7) * 0.08;
    leftArm.rotation.x = Math.sin(frame * 1.5) * 0.025;
    rightArm.rotation.x = -0.10 + Math.sin(frame * 1.5 + 0.8) * 0.025;
    leftLeg.rotation.x = Math.sin(frame * 1.1) * 0.012;
    rightLeg.rotation.x = -Math.sin(frame * 1.1) * 0.012;
    ring.rotation.z = frame * 0.65;
    ring2.rotation.z = -frame * 0.42;
    beacon.rotation.y += 0.002;
    scanBeam.rotation.y = frame * 0.34;
    scanBeam.material.opacity = 0.045 + (Math.sin(frame*2.2)+1)*0.025;
    dropship.position.x = -19 + ((frame*1.8)%42);
    dropship.position.y = 8 + Math.sin(frame*2.1)*.35;
    dropship.rotation.z = Math.sin(frame*1.1)*.025;
    dust.rotation.y = frame * 0.12;
    camera.position.x = Math.sin(frame) * 0.65;
    camera.position.y = 7.4 + Math.sin(frame * 1.4) * 0.14;
    camera.lookAt(0, 2.1, 0);
    renderer.render(scene, camera);
    host.classList.add("world-ready");
    requestAnimationFrame(tick);
  };
  tick();
} else if (host) {
  host.classList.add("reduced-motion");
}
