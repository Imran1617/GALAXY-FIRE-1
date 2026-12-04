import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";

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
  camera.position.set(0, 8.2, 22);
  camera.lookAt(0, 2.6, 0);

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

  const beacon = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 5.4, 8), structureMat);
  pole.position.y = 2.7;
  beacon.add(pole);
  const beaconLight = new THREE.PointLight(0x55eaff, 24, 18);
  beaconLight.position.y = 5.3;
  beacon.add(beaconLight);
  beacon.position.set(8.2, -0.8, -7);
  scene.add(beacon);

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
    frame += 0.0035;
    ring.rotation.z = frame * 0.65;
    ring2.rotation.z = -frame * 0.42;
    beacon.rotation.y += 0.002;
    dust.rotation.y = frame * 0.12;
    camera.position.x = Math.sin(frame) * 0.65;
    camera.position.y = 8.2 + Math.sin(frame * 1.4) * 0.18;
    camera.lookAt(0, 2.6, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();
} else if (host) {
  host.classList.add("reduced-motion");
}
