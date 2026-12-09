// 08 · The full program: thumbnails of the real WeGuide World buildings (assets/models/game/*.glb), rendered once
// in the browser with one temporary WebGL renderer, then released. Starts while slide 07 is showing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const slide = document.querySelector('.s-program');
if (slide) {
  const prev = slide.previousElementSibling;
  let done = false;
  async function render() {
    if (done) return; done = true;
    if (slide.dataset.steps < 4) return;   // master: the buildings click is not shown, so skip loading its 11 models
    const imgs = [...slide.querySelectorAll('img[data-glb]')], S = 240;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(S, S, false); renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.3;
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
    scene.add(new THREE.HemisphereLight('#ffffff', '#d9d2ff', 0.9));
    const sun = new THREE.DirectionalLight('#fff3e2', 2.6); sun.position.set(-4, 8, 6); scene.add(sun);
    const rim = new THREE.DirectionalLight('#b9a8ff', 1.2); rim.position.set(5, 4, -6); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), h = {};
    for (const img of imgs) {
      try {
        const g = (await loader.loadAsync(`assets/models/game/${img.dataset.glb}.glb`)).scene;
        g.traverse(n => { if (n.isMesh) [].concat(n.material).forEach(m => { if (m && m.color) { m.color.getHSL(h); if (h.s > 0.06) m.color.setHSL(h.h, Math.min(1, h.s * 1.3 + 0.04), h.l * 0.95); } }); });
        const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
        const k = 2 / Math.max(sz.x, sz.y, sz.z); g.scale.setScalar(k); g.position.set(-c.x * k, -c.y * k, -c.z * k); g.rotation.y = -0.6;
        scene.add(g);
        cam.position.set(2.7, 2.0, 3.0); cam.lookAt(0, -0.05, 0);
        renderer.render(scene, cam);
        img.src = renderer.domElement.toDataURL('image/png'); img.classList.add('ready');
        scene.remove(g);
      } catch (e) { /* a missing model leaves its tile without a picture */ }
    }
    renderer.dispose(); renderer.forceContextLoss();
  }
  const sync = () => { if (slide.classList.contains('is-active') || (prev && prev.classList.contains('is-active'))) render(); };
  const mo = new MutationObserver(sync);
  mo.observe(slide, { attributes: true, attributeFilter: ['class'] });
  if (prev) mo.observe(prev, { attributes: true, attributeFilter: ['class'] });
  sync();
}
