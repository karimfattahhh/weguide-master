// 03 · The destination: the real WeGuide Decision Tower (assets/models/decision-tower.glb, the Higgsfield
// image-to-3D model also used in ~/code/weguide-presentation), live in three.js on a slow turntable.
// Each tier gets a warm glow shell when it lights. The HTML floor labels (the morph targets) are placed at
// the projected height of their tier once the model has loaded.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const slide = document.querySelector('.s-dest');
const canvas = document.getElementById('ds-canvas');
if (slide && canvas) {
  // the canvas box in slide coordinates (1920 × 1080), kept in step with style.css
  const BOX = { left: 640, top: 40, w: 960, h: 1000 };
  // tier bands as fractions of the model's height (measured for this model in the 4240 deck), plus the rocket
  const TIERS = [[0.09, 0.37], [0.40, 0.585], [0.60, 0.745]], TOP = [0.775, 1.0];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight('#ffffff', '#e8e2ff', 1.1));
  const sun = new THREE.DirectionalLight('#fff4e6', 2.2);
  sun.position.set(6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  scene.add(sun);
  // a cool violet rim from behind, so the silhouette separates from the white page
  const rim = new THREE.DirectionalLight('#9d84ff', 2.4); rim.position.set(-7, 6, -9); scene.add(rim);
  const fill = new THREE.PointLight('#ffd9a8', 18, 30, 1.6); fill.position.set(4, 2, 6); scene.add(fill);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({ opacity: 0.12 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const camera = new THREE.PerspectiveCamera(26, BOX.w / BOX.h, 0.1, 200);
  const turn = new THREE.Group(); scene.add(turn);

  const shells = [];   // per tier, then the rocket
  let H = 1, ready = false;

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load('assets/models/decision-tower.glb', (gl) => {
    const m = gl.scene;
    m.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; });
    const b0 = new THREE.Box3().setFromObject(m), sz = b0.getSize(new THREE.Vector3());
    m.scale.setScalar(7 / sz.y);
    const b1 = new THREE.Box3().setFromObject(m), c = b1.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b1.min.y, -c.z);
    m.rotation.y = -0.5;
    turn.add(m); turn.updateMatrixWorld(true);
    H = new THREE.Box3().setFromObject(turn).max.y;

    // glow shells: the same mesh, additive, clipped to one band each
    const meshes = []; m.traverse(n => { if (n.isMesh) meshes.push(n); });
    [...TIERS, TOP].forEach(([f0, f1], i) => {
      const mat = new THREE.MeshBasicMaterial({
        color: i < 3 ? '#ffd27a' : '#b9a4ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false,
        clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), H * f1), new THREE.Plane(new THREE.Vector3(0, 1, 0), -H * f0)],
      });
      const g = new THREE.Group();
      meshes.forEach(ms => { const cl = new THREE.Mesh(ms.geometry, mat); cl.matrixAutoUpdate = false; cl.matrix.copy(ms.matrixWorld); g.add(cl); });
      g.scale.setScalar(1.004); turn.add(g);
      shells.push({ mat, want: 0 });
    });

    // frame the tower: centered, a little from above
    const look = new THREE.Vector3(0, H * 0.47, 0);
    camera.position.set(0, H * 0.92, H * 3.25);
    camera.lookAt(look);
    camera.updateMatrixWorld(true);

    // place each floor label at the projected middle of its tier, keeping at least 136 px between labels
    const ys = TIERS.map(([f0, f1]) => { const p = new THREE.Vector3(0, H * (f0 + f1) / 2, 0).project(camera); return BOX.top + (1 - p.y) / 2 * BOX.h; });
    for (let i = 1; i < 3; i++) if (ys[i - 1] - ys[i] < 136) ys[i] = ys[i - 1] - 136;   // Level 1 is lowest; push the upper ones up
    ys.forEach((y, i) => {
      const el = slide.querySelector(`.ds-floor[data-morph="need-${i + 1}"]`);
      if (el) el.style.top = Math.round(y - 56) + 'px';
    });
    ready = true; size(); sync();
  });

  // soft clouds drifting around the tower (assets/models/cloud.glb, the same cloud as the WeGuide World scenes)
  const clouds = [];
  loader.load('assets/models/cloud.glb', (gl) => {
    const src = gl.scene, b = new THREE.Box3().setFromObject(src), sz = b.getSize(new THREE.Vector3());
    src.traverse(n => { if (n.isMesh) { n.material = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#efeaff', emissiveIntensity: .55, roughness: 1, transparent: true, depthWrite: false }); } });
    // [radius, height as a share of the tower, start angle, width, speed]
    [[2.7, .16, 0.4, 1.5, .05], [3.0, .55, 2.4, 1.8, -.035], [2.5, .9, 4.3, 1.3, .04], [3.1, .34, 5.4, 1.6, -.03]].forEach(([r, f, a, w, v]) => {
      const c = src.clone(true); c.scale.setScalar(w / Math.max(sz.x, sz.z));
      const g = new THREE.Group(); g.add(c); scene.add(g);
      clouds.push({ g, c, r, f, a, v, mats: [] }); c.traverse(n => n.isMesh && clouds.at(-1).mats.push(n.material));
    });
  });

  // render size follows the deck's scale, so the 3D stays sharp at any window size
  function size() {
    const k = document.getElementById('deck').getBoundingClientRect().width / 1920;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * k);
    renderer.setSize(BOX.w, BOX.h, false);
  }
  window.addEventListener('resize', size);

  // which tiers glow follows the click: 0 lights them in turn, 1 stops at Level 2, 2 lights all and the rocket
  let entered = 0, lastAt = null;
  function sync() {
    const at = slide.dataset.at, active = slide.classList.contains('is-active');
    if (active && (at !== lastAt || !entered)) { if (!entered) entered = performance.now(); lastAt = at; }
    if (!active) { entered = 0; lastAt = null; }
  }
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!ready || !slide.classList.contains('is-active')) return;
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    turn.rotation.y += dt * 0.12;
    clouds.forEach(k => {
      k.a += dt * k.v;
      k.g.position.set(Math.cos(k.a) * k.r, H * k.f + Math.sin(t * .5 + k.r) * .08, Math.sin(k.a) * k.r);
      // fade a cloud as it passes in front of the tower, so it never hides a tier
      const front = Math.max(0, Math.sin(k.a)), op = 0.95 - front * 0.75;
      k.mats.forEach(m => { m.opacity = op; });
    });
    const at = slide.dataset.at, since = (performance.now() - entered) / 1000;
    shells.forEach((s, i) => {
      let want = 0;
      if (i < 3) want = at === '0' ? (since > 1.1 + i * 0.55 ? 0.3 : 0) : at === '1' ? (i < 2 ? 0.3 : 0) : 0.3;
      else want = at === '2' ? 0.25 + Math.sin(t * 3) * 0.15 : 0;   // the rocket: ready, not yet
      s.mat.opacity += (want - s.mat.opacity) * Math.min(1, dt * 5);
    });
    renderer.render(scene, camera);
  });
}
