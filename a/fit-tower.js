// Master · How it fits: the real Decision Tower (assets/models/decision-tower.glb) on the dark slide,
// on a slow turntable with a violet rim, shown from the third line ("The Tower shows the purpose and progress").
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const slide = document.querySelector('.s-fit');
const canvas = document.getElementById('ft-canvas');
if (slide && canvas) {
  const W = 600, H0 = 740;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight('#ffffff', '#3b2c7a', 1.2));
  const sun = new THREE.DirectionalLight('#fff4e6', 2.4); sun.position.set(6, 12, 8); scene.add(sun);
  const rim = new THREE.DirectionalLight('#9d84ff', 4.0); rim.position.set(-7, 6, -9); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#7aa2ff', 2.0); rim2.position.set(8, 4, -6); scene.add(rim2);
  const camera = new THREE.PerspectiveCamera(26, W / H0, 0.1, 200);
  const turn = new THREE.Group(); scene.add(turn);
  let ready = false;
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('assets/models/decision-tower.glb', (gl) => {
    const m = gl.scene;
    const b0 = new THREE.Box3().setFromObject(m), sz = b0.getSize(new THREE.Vector3());
    m.scale.setScalar(7 / sz.y);
    const b1 = new THREE.Box3().setFromObject(m), c = b1.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b1.min.y, -c.z); m.rotation.y = -0.5; turn.add(m);
    const H = new THREE.Box3().setFromObject(turn).max.y;
    camera.position.set(0, H * 0.7, H * 3.1); camera.lookAt(0, H * 0.48, 0);
    ready = true; size();
  });
  function size() {
    const deck = document.getElementById('deck'); const k = deck ? deck.getBoundingClientRect().width / 1920 : 1;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * k);
    renderer.setSize(W, H0, false);
  }
  window.addEventListener('resize', size);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    if (!ready || !slide.classList.contains('is-active')) return;
    turn.rotation.y += dt * 0.16;
    renderer.render(scene, camera);
  });
}
