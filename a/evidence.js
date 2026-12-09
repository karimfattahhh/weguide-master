// 06 · Evidence and human guidance: a small live Decision Tower (the same decision-tower.glb as slide 03)
// with Level 1 glowing, rendered only while the slide shows and loaded once the slide before it is reached.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const slide = document.querySelector('.s-evidence');
const canvas = document.getElementById('mx-canvas');
const prev = slide && slide.previousElementSibling;
if (slide && canvas) {
  const BW = 560, BH = 520;
  let renderer, scene, camera, turn, glow, started = false, ready = false;

  function start() {
    if (started) return; started = true;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    size();
    scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    scene.add(new THREE.HemisphereLight('#ffffff', '#e8e2ff', 1.1));
    const sun = new THREE.DirectionalLight('#fff4e6', 2.2); sun.position.set(6, 12, 8); scene.add(sun);
    const rim = new THREE.DirectionalLight('#9d84ff', 2.2); rim.position.set(-7, 6, -9); scene.add(rim);
    camera = new THREE.PerspectiveCamera(24, BW / BH, 0.1, 200);
    turn = new THREE.Group(); scene.add(turn);
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('assets/models/decision-tower.glb', (gl) => {
      const m = gl.scene, b0 = new THREE.Box3().setFromObject(m), sz = b0.getSize(new THREE.Vector3());
      m.scale.setScalar(7 / sz.y);
      const b1 = new THREE.Box3().setFromObject(m), c = b1.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -b1.min.y, -c.z); m.rotation.y = -0.5;
      turn.add(m); turn.updateMatrixWorld(true);
      const H = new THREE.Box3().setFromObject(turn).max.y;
      // Level 1's band glows (same band as slide 03)
      const mat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
        clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), H * 0.37), new THREE.Plane(new THREE.Vector3(0, 1, 0), -H * 0.09)] });
      glow = new THREE.Group();
      m.traverse(n => { if (n.isMesh) { const cl = new THREE.Mesh(n.geometry, mat); cl.matrixAutoUpdate = false; cl.matrix.copy(n.matrixWorld); glow.add(cl); } });
      glow.scale.setScalar(1.004); glow.userData.mat = mat; turn.add(glow);
      camera.position.set(0, H * 0.75, H * 3.3); camera.lookAt(0, H * 0.46, 0);
      ready = true;
    });
  }
  function size() {
    if (!renderer) return;
    const k = document.getElementById('deck').getBoundingClientRect().width / 1920;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * k);
    renderer.setSize(BW, BH, false);
  }
  window.addEventListener('resize', size);
  const sync = () => { if (slide.classList.contains('is-active') || (prev && prev.classList.contains('is-active'))) start(); };
  const mo = new MutationObserver(sync);
  mo.observe(slide, { attributes: true, attributeFilter: ['class'] });
  if (prev) mo.observe(prev, { attributes: true, attributeFilter: ['class'] });
  sync();

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    if (!ready || !slide.classList.contains('is-active')) return;
    turn.rotation.y += dt * 0.2;
    const want = +slide.dataset.at >= 3 ? 0.28 + Math.sin(t * 2.4) * 0.1 : 0;
    glow.userData.mat.opacity += (want - glow.userData.mat.opacity) * Math.min(1, dt * 4);
    renderer.render(scene, camera);
  })();
}
