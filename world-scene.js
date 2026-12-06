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
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.45));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b2634, 0.027);
  const camera = new THREE.PerspectiveCamera(39, host.clientWidth / host.clientHeight, 0.1, 180);
  camera.position.set(2.15, 6.45, 13.8);
  camera.lookAt(2.15, 2.05, 0.55);

  scene.add(new THREE.HemisphereLight(0x9be8ff, 0x17221f, 2.0));
  const key = new THREE.DirectionalLight(0xffd59a, 3.2);
  key.position.set(-8, 15, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24;
  key.shadow.camera.top = 24; key.shadow.camera.bottom = -24;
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

  // Original Lion Island environment: a sculpted radial terrain mesh with a
  // sandy shoreline, layered rock shelves, a winding access road and authored
  // tropical vegetation. Geometry is deliberately batched into a small number
  // of meshes to keep the opening scene practical on mobile devices.
  const island = new THREE.Group();
  island.name = "GF1_LION_ISLAND_ENVIRONMENT";
  scene.add(island);

  const terrainGeometry = new THREE.BufferGeometry();
  const terrainPositions = [], terrainColors = [], terrainIndices = [];
  const terrainRings = 22, terrainSegments = 72;
  const terrainPalette = [
    new THREE.Color(0x243e32), new THREE.Color(0x35543a),
    new THREE.Color(0x526044), new THREE.Color(0x776d4b)
  ];
  for (let ringIndex = 0; ringIndex <= terrainRings; ringIndex++) {
    const radius01 = ringIndex / terrainRings;
    for (let segment = 0; segment <= terrainSegments; segment++) {
      const angle = segment / terrainSegments * Math.PI * 2;
      const edgeNoise = Math.sin(angle * 5.0 + 0.7) * 0.035 + Math.sin(angle * 9.0) * 0.018;
      const radius = 11.6 * radius01 * (1 + edgeNoise);
      const x = Math.cos(angle) * radius * 1.27;
      const z = Math.sin(angle) * radius * 0.88;
      const hillA = Math.exp(-(((x + 3.4) / 4.8) ** 2 + ((z + 2.2) / 4.1) ** 2));
      const hillB = Math.exp(-(((x - 4.0) / 3.2) ** 2 + ((z + 4.0) / 3.7) ** 2));
      const ridge = Math.max(0, Math.sin(angle * 2.4 + 0.8)) * radius01;
      const roughness = Math.sin(x * 0.72 + z * 0.31) * 0.12 + Math.cos(z * 0.9 - x * 0.24) * 0.1;
      const y = -0.72 + hillA * 2.2 + hillB * 1.25 + ridge * 0.55 * radius01 + roughness * radius01;
      terrainPositions.push(x, y, z - 1.5);
      const blend = THREE.MathUtils.clamp((y + 0.1) / 2.6, 0, 0.999);
      const paletteIndex = Math.floor(blend * 3);
      const terrainColor = terrainPalette[paletteIndex].clone().lerp(terrainPalette[paletteIndex + 1], blend * 3 - paletteIndex);
      const variation = 0.94 + (Math.sin(x * 1.8 + z * 0.7) * 0.025);
      terrainColor.multiplyScalar(variation);
      terrainColors.push(terrainColor.r, terrainColor.g, terrainColor.b);
      if (ringIndex < terrainRings && segment < terrainSegments) {
        const a = ringIndex * (terrainSegments + 1) + segment;
        const b = a + terrainSegments + 1;
        terrainIndices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  terrainGeometry.setAttribute("position", new THREE.Float32BufferAttribute(terrainPositions, 3));
  terrainGeometry.setAttribute("color", new THREE.Float32BufferAttribute(terrainColors, 3));
  terrainGeometry.setIndex(terrainIndices);
  terrainGeometry.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0.01
  }));
  terrain.name = "GF1_Lion_Island_Terrain";
  terrain.receiveShadow = true;
  island.add(terrain);

  const beach = new THREE.Mesh(
    new THREE.TorusGeometry(11.55, 0.82, 5, 100),
    new THREE.MeshStandardMaterial({ color: 0xb49a69, roughness: 1 })
  );
  beach.name = "GF1_Lion_Island_Sandy_Shore";
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, -0.78, -1.5);
  beach.scale.set(1.27, 0.88, 1);
  island.add(beach);

  const rockMaterials = [0x35434a, 0x46514c, 0x596052, 0x293b43].map(color => mat(color, 0.94));
  for (let i = 0; i < 28; i++) {
    const angle = i / 28 * Math.PI * 2;
    const radius = 9.6 + Math.sin(i * 2.17) * 0.7;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.8 + (i % 4) * 0.22, 1),
      rockMaterials[i % rockMaterials.length]
    );
    boulder.position.set(Math.cos(angle) * radius * 1.23, -0.28 + (i % 3) * 0.12, -1.5 + Math.sin(angle) * radius * 0.84);
    boulder.rotation.set(i * 0.31, i * 0.73, i * 0.19);
    boulder.scale.set(1.35, 0.82 + (i % 3) * 0.18, 0.9);
    boulder.castShadow = true;
    island.add(boulder);
  }

  // A pale dirt track leads from the beach toward the central outpost.
  const trackPoints = [
    new THREE.Vector3(-10.8, -0.12, 2.2),
    new THREE.Vector3(-7.4, 0.05, 1.0),
    new THREE.Vector3(-4.1, 0.25, -0.4),
    new THREE.Vector3(-1.0, 0.48, -2.0),
    new THREE.Vector3(2.7, 0.32, -3.6),
    new THREE.Vector3(6.4, 0.05, -5.8)
  ];
  const track = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trackPoints), 48, 0.62, 7, false),
    new THREE.MeshStandardMaterial({ color: 0x9b895f, roughness: 1 })
  );
  track.name = "GF1_Lion_Island_Dirt_Track";
  island.add(track);

  // Distant ridgeline: irregular overlapping rock masses rather than repeated cones.
  const ridgeGroup = new THREE.Group();
  ridgeGroup.name = "GF1_Lion_Island_Distant_Ridge";
  for (let i = 0; i < 13; i++) {
    const peak = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.1 + (i % 4) * 0.72, 1),
      rockMaterials[(i + 1) % rockMaterials.length]
    );
    peak.position.set(-25 + i * 4.15, -0.6 + (i % 3) * 0.48, -22 - (i % 4) * 2.4);
    peak.scale.set(1.2, 1.35 + (i % 3) * 0.25, 0.72);
    peak.rotation.y = i * 0.42;
    ridgeGroup.add(peak);
  }
  scene.add(ridgeGroup);

  // Multi-part island outpost with foundations, roof overhangs, doors and lit windows.
  const outpost = new THREE.Group();
  outpost.name = "GF1_Lion_Island_Outpost";
  const wallMat = mat(0x52615c, 0.88, 0.04);
  const roofMat = mat(0x263640, 0.62, 0.32);
  const trimMat = mat(0x9c8356, 0.74, 0.12);
  const windowWarm = new THREE.MeshStandardMaterial({ color: 0xffc66f, emissive: 0x8b4d12, emissiveIntensity: 0.8 });
  const windowCool = new THREE.MeshStandardMaterial({ color: 0x69e7ff, emissive: 0x126b85, emissiveIntensity: 0.65 });
  for (let i = 0; i < 4; i++) {
    const w = 2.15 + (i % 2) * 0.72, h = 1.95 + (i % 3) * 0.42;
    const x = -6.4 + i * 4.05, z = -5.8 - (i % 2) * 1.7;
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.24, 2.1), rockMat);
    foundation.position.set(x, -0.45, z);
    outpost.add(foundation);
    const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.75), wallMat);
    building.position.set(x, h / 2 - 0.34, z);
    building.castShadow = true;
    building.receiveShadow = true;
    outpost.add(building);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.22, 2.2), roofMat);
    roof.position.set(x, h + 0.02 - 0.34, z);
    roof.castShadow = true;
    outpost.add(roof);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 0.12), trimMat);
    fascia.position.set(x, h - 0.1, z + 1.12);
    outpost.add(fascia);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.12, 0.08), roofMat);
    door.position.set(x + 0.54, 0.22, z + 0.91);
    outpost.add(door);
    for (let j = 0; j < 2; j++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), i % 2 ? windowCool : windowWarm);
      win.position.set(x - 0.48 + j * 1.05, 0.62, z + 0.89);
      outpost.add(win);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.14), trimMat);
      sill.position.set(win.position.x, 0.34, z + 0.94);
      outpost.add(sill);
    }
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.24), roofMat);
    vent.position.set(x - 0.4, h + 0.22, z - 0.2);
    outpost.add(vent);
  }
  scene.add(outpost);

  // Tropical trees use tapered trunks and layered broad fronds, with a few
  // understory shrubs to break up the skyline and give the island depth.
  const vegetation = new THREE.Group();
  vegetation.name = "GF1_Lion_Island_Tropical_Vegetation";
  const trunkMat = mat(0x59432f, 0.98);
  const leafMats = [mat(0x1c5945), mat(0x28704d), mat(0x3d8050)];
  const treeSpots = [
    [-12.2, -4.2], [-10.5, -8.0], [-8.8, 3.8], [-7.5, -9.1],
    [9.8, -7.8], [12.2, -3.8], [10.8, 3.1], [7.6, -9.4],
    [-13.2, 0.8], [13.1, 0.7], [-3.2, -10.0], [4.0, -10.2]
  ];
  for (let i = 0; i < treeSpots.length; i++) {
    const [x, z] = treeSpots[i];
    const height = 3.3 + (i % 4) * 0.48;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.27, height, 8), trunkMat);
    trunk.position.set(x, height / 2 - 0.28, z);
    trunk.rotation.z = Math.sin(i * 1.7) * 0.08;
    trunk.castShadow = true;
    vegetation.add(trunk);
    const crownY = height - 0.12;
    // Broad curved palm fronds with tapered tips and a raised central rib.
    for (let frond = 0; frond < 9; frond++) {
      const angle = frond / 9 * Math.PI * 2 + i * 0.37;
      const length = 2.0 + (frond % 3) * 0.22;
      const positions = [], indices = [];
      const segments = 9;
      for (let step = 0; step <= segments; step++) {
        const t = step / segments;
        const halfWidth = Math.sin(Math.PI * t) * 0.22 * (1 - t * 0.35);
        const px = t * length;
        const py = -0.92 * t * t + Math.sin(t * Math.PI) * 0.12;
        positions.push(px, py, -halfWidth, px, py + 0.035, 0, px, py, halfWidth);
        if (step < segments) {
          const a = step * 3;
          indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
        }
      }
      const frondGeometry = new THREE.BufferGeometry();
      frondGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      frondGeometry.setIndex(indices);
      frondGeometry.computeVertexNormals();
      const frondMesh = new THREE.Mesh(frondGeometry, leafMats[(i + frond) % leafMats.length]);
      frondMesh.material.side = THREE.DoubleSide;
      frondMesh.position.set(x, crownY, z);
      frondMesh.rotation.y = -angle;
      frondMesh.rotation.z = -0.08 + Math.sin(angle) * 0.12;
      vegetation.add(frondMesh);
      const veinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(length * 0.34, -0.08, 0),
        new THREE.Vector3(length * 0.68, -0.38, 0),
        new THREE.Vector3(length, -0.92, 0)
      ]);
      const vein = new THREE.Mesh(new THREE.TubeGeometry(veinCurve, 8, 0.018, 4, false), trunkMat);
      vein.position.set(x, crownY, z);
      vein.rotation.y = -angle;
      vein.rotation.z = -0.08 + Math.sin(angle) * 0.12;
      vegetation.add(vein);
    }
  }
  for (let i = 0; i < 20; i++) {
    const angle = i * 2.399;
    const radius = 5.4 + (i % 5) * 0.7;
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + (i % 3) * 0.12, 1), leafMats[i % leafMats.length]);
    shrub.position.set(Math.cos(angle) * radius * 1.15, 0.12, -1.5 + Math.sin(angle) * radius * 0.82);
    shrub.scale.set(1.25, 0.8, 1);
    vegetation.add(shrub);
  }
  scene.add(vegetation);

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
      operativeActions["Rifle aim idle"] ||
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
    terrain.material.color.setHex(t.land);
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
    camera.position.x = 2.15 + Math.sin(frame) * 0.22;
    camera.position.y = 6.45 + Math.sin(frame * 1.4) * 0.11;
    camera.lookAt(2.15, 2.05, 0.55);
    renderer.render(scene, camera);
    host.classList.add("world-ready");
    requestAnimationFrame(tick);
  };
  tick();
} else if (host) {
  host.classList.add("reduced-motion");
}
