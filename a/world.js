// 04 · WeGuide World: the real town, exported from the game (assets/rooms/town.json) with its heavy building
// meshes put back from the game's own GLB files (assets/models/game/), the same way ~/code/weguide-presentation does it.
// One overview: the four places glow and HTML pins follow them on screen (slide 05 visits each one).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const slide = document.querySelector('.s-world');
const canvas = document.getElementById('wd-canvas');
const prev = document.querySelector('.s-dest');   // start loading while the slide before is showing
if (slide && canvas) {
  const W = 1920, H = 1080;
  const FILES = ['voxel-villa', 'crescent-courtyard', 'lumen-pavilion', 'lau-sage', 'academy-gateway', 'news-headquarters', 'question-hub',
    'progress-vault', 'circle-achievement', 'market-stall', 'train-station', 'neon-sky-terminal', 'ultraviolet-express', 'cloud', 'plane-opt'];
  // the four places, by click; the Universe of Majors has no building, so it hangs in the sky (position from the 4240 deck)
  const PLACES = { universe: { sky: [40, 26, -52] }, mission: { file: 'progress-vault', h: 11.5 }, portfolio: { file: 'circle-achievement', h: 9 }, counseling: { file: 'lumen-pavilion', h: 11.5 } };
  const KEYS = ['universe', 'mission', 'portfolio', 'counseling'];   // all four are marked from the first click

  let renderer, scene, camera, started = false, ready = false;
  const anchors = {}, rings = {};
  const pos = new THREE.Vector3(2, 110, 130), look = new THREE.Vector3(2, 0, -16);
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();

  function vivid(root) {
    const h = {};
    root.traverse(n => {
      if (!n.isMesh) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (!m || !m.color || m.userData.vivid) return; m.userData.vivid = true;
        m.color.getHSL(h); if (h.s > 0.06) m.color.setHSL(h.h, Math.min(1, h.s * 1.35 + 0.04), h.l * 0.93);
      });
    });
  }

  async function start() {
    if (started) return; started = true;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    size();

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#BFDDF6', 230, 640);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.28;
    scene.add(new THREE.HemisphereLight('#ffffff', '#cfd8ff', 0.5));
    const sun = new THREE.DirectionalLight('#fff3e2', 3.1);
    sun.position.set(-40, 70, 60); sun.target.position.set(0, 0, 15); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.4;
    Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 400 });
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight('#b9a8ff', 0.7); rim.position.set(60, 40, -80); scene.add(rim);
    camera = new THREE.PerspectiveCamera(46, W / H, 1, 1200);

    const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [data] = await Promise.all([fetch('assets/rooms/town.json').then(r => r.json())]);
    const town = new THREE.ObjectLoader().parse(data.town);
    const index = {}, from = {};
    await Promise.all(FILES.map(async f => {
      const g = (await gltf.loadAsync('assets/models/game/' + f + '.glb')).scene;
      g.traverse(n => { if (n.isMesh) { const ge = n.geometry, key = ge.attributes.position.count + '/' + (ge.index ? ge.index.count : 0); index[key] = ge; from[key] = f; } });
    }));
    const placed = {};
    town.traverse(n => {
      const r = n.isMesh && data.refs[n.uuid]; if (!r) return;
      const key = r.v + '/' + r.i, ge = index[key];
      if (ge) { n.geometry = ge; let top = n; while (top.parent && top.parent !== town) top = top.parent; (placed[from[key]] = placed[from[key]] || []).push(top); } else n.visible = false;
    });
    // the player's avatar stays in the game
    town.updateMatrixWorld(true);
    let sk = null; town.traverse(n => { if (n.isSkinnedMesh) sk = n; });
    if (sk) { const av = sk.parent.parent.parent.parent; av.parent.remove(av); }
    town.traverse(n => {
      if (!n.isMesh) return; n.castShadow = n.receiveShadow = true;
      const m = n.material; if (m && m.vertexColors && !n.geometry.attributes.color) {   // runtime vertex colors don't survive the export
        m.vertexColors = false; m.needsUpdate = true;
        if (new THREE.Box3().setFromObject(n).getSize(new THREE.Vector3()).x > 200) { m.color.set('#5FB23A'); m.userData.vivid = true; }   // the grass
      }
    });
    vivid(town); scene.add(town); town.updateMatrixWorld(true);

    // anchors and a soft violet ground ring for each place
    for (const [k, p] of Object.entries(PLACES)) {
      if (p.sky) { anchors[k] = new THREE.Vector3(...p.sky); continue; }
      const top = (placed[p.file] || [])[0]; if (!top) continue;
      const b = new THREE.Box3().setFromObject(top), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
      anchors[k] = new THREE.Vector3(c.x, b.max.y + 1.5, c.z);
      const r = Math.max(sz.x, sz.z) * 0.62;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 1.1, 96), new THREE.MeshBasicMaterial({ color: '#8f6bff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, b.min.y + 0.25, c.z); scene.add(ring); rings[k] = ring;
    }
    // the Universe of Majors: a small cluster of stars over the town
    const N = 260, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 7); sp.set([v.x, v.y * 0.6 - 3, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 64; const x = dot.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(176,150,255,1)'); gr.addColorStop(.55, 'rgba(110,65,244,.55)'); gr.addColorStop(1, 'rgba(110,65,244,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 2.2, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    stars.position.set(...PLACES.universe.sky); scene.add(stars); rings.universe = stars;

    ready = true; canvas.classList.add('ready'); shot(true);
  }

  // where the camera wants to be for the current click
  function shot(jump) {
    { wantPos.set(-30, 92, 100); wantLook.set(-42, 0, -14); }   // overview; aimed a little left so the town sits right of the copy
    if (jump) { pos.copy(wantPos).add(new THREE.Vector3(0, 26, 34)); look.copy(wantLook); }
    if (jump === 'dive') { pos.copy(wantPos).add(new THREE.Vector3(10, 150, 40)); look.copy(wantLook).add(new THREE.Vector3(0, 0, -30)); }   // from high above, as if from the top of the Tower
  }

  function size() {
    if (!renderer) return;
    const k = document.getElementById('deck').getBoundingClientRect().width / W;
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1) * k);
    renderer.setSize(W, H, false);
  }
  window.addEventListener('resize', size);

  // videos: load and play only the one showing
  // each recording plays once, a little slower than real time, and its feed fills in as each moment passes (li[data-t], seconds)
  function videos() {
    slide.querySelectorAll('.wd-demo').forEach(d => {
      const v = d.querySelector('video');
      const on = slide.classList.contains('is-active') && d.classList.contains('on') && !d.classList.contains('gone');
      if (on && !d._on) {
        if (!v.src) v.src = v.dataset.src;
        d.querySelectorAll('.wd-feed li').forEach(li => li.classList.remove('seen', 'now'));
        v.currentTime = 0; v.playbackRate = 0.8; v.play().catch(() => {});
      } else if (!on && d._on) v.pause();
      d._on = on;
    });
  }
  function feeds() {
    slide.querySelectorAll('.wd-demo.on:not(.gone)').forEach(d => {
      const v = d.querySelector('video'); if (!v || !v.src) return;
      let fresh = null;
      d.querySelectorAll('.wd-feed li').forEach(li => { if (!li.classList.contains('seen') && v.currentTime >= +li.dataset.t) { li.classList.add('seen'); fresh = li; } });
      if (fresh) {
        d.querySelectorAll('.wd-feed li.now').forEach(li => li.classList.remove('now')); fresh.classList.add('now');
        const tap = d.querySelector('.wd-tap'), dev = d.querySelector('.wd-device');
        tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
        dev.classList.add('flash'); clearTimeout(dev._f); dev._f = setTimeout(() => dev.classList.remove('flash'), 450);
      }
    });
  }

  let wasOn = false;
  function sync() {
    const on = slide.classList.contains('is-active');
    if (on || (prev && prev.classList.contains('is-active'))) start();
    if (ready) shot(on && !wasOn && (+slide.dataset.at || 0) === 0 ? 'dive' : false);
    wasOn = on;
    videos();
  }
  const mo = new MutationObserver(sync);
  mo.observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
  if (prev) mo.observe(prev, { attributes: true, attributeFilter: ['class'] });
  sync();

  const pins = [...slide.querySelectorAll('.wd-pin')], v3 = new THREE.Vector3(), clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    if (slide.classList.contains('is-active')) feeds();
    if (!ready || !slide.classList.contains('is-active')) return;
    const e = 1 - Math.exp(-dt * 1.6);
    pos.lerp(wantPos, e); look.lerp(wantLook, e);
    const sway = Math.sin(t * 0.18) * 4;
    camera.position.set(pos.x + sway, pos.y + Math.sin(t * 0.25) * 1.2, pos.z);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const at = +slide.dataset.at || 0;
    KEYS.forEach((k, i) => {
      const o = rings[k]; if (!o) return;
      const want = 0.5 + Math.sin(t * 2.4 + i * 1.3) * 0.18;
      o.material.opacity += ((k === 'universe' ? Math.min(1, want * 1.6) : want) - o.material.opacity) * Math.min(1, dt * 4);
    });
    rings.universe && (rings.universe.rotation.y += dt * 0.05);
    renderer.render(scene, camera);
    // pins follow their places
    pins.forEach(p => {
      const a = anchors[p.dataset.k]; if (!a) return;
      v3.copy(a).project(camera);
      const off = v3.z > 1 || Math.abs(v3.x) > 0.95 || v3.y > 0.8 || v3.y < -1;
      p.classList.toggle('hid', off);
      p.style.left = ((v3.x + 1) / 2 * W).toFixed(1) + 'px';
      p.style.top = ((1 - v3.y) / 2 * H).toFixed(1) + 'px';
    });
  }
  loop();
}
