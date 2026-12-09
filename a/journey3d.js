// 05 · Maya's journey, inside the real places. One three.js stage behind the copy:
//  · step 1 (click 2), explores: the Universe of Majors, a night sky where every star is a career (408 careers and
//    114 majors, the app's own counts, spread over its ten fields); Business and law lights up and her marked star glows.
//    Built after the 4240 deck's Universe (~/code/weguide-presentation/js/stage.js, buildUniverse).
//  · steps 2–6 (clicks 3–7): the real building from the game (assets/models/game/) on a small island, Maya beside it
//    (the 4240 deck's Maya avatar, assets/avatars/maya-world.json); her counselor joins at the Counseling Center.
// Loaded while slide 04 shows; renders only while slide 05 shows a step that has a place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadAvatar } from './mj-avatar.js';

const slide = document.querySelector('.s-journey');
const canvas = document.getElementById('mj-canvas');
const prev = document.querySelector('.s-world');
if (slide && canvas) {
  const W = 1920, H = 1080;
  // click → place. Reflection happens on the mission, so it stays at the Mission Machine and moves in on Maya.
  const PLACE = { 2: 'universe', 3: 'mission', 4: 'mission', 5: 'portfolio', 6: 'counseling', 7: 'counseling' };
  const BUILD = { mission: 'progress-vault', portfolio: 'circle-achievement', counseling: 'lumen-pavilion' };
  // camera per click: [position], [look at]. The subject sits between the copy (left) and Maya's record (right).
  const SHOT = {
    3: [[-5, 6, 21], [-3.4, 2.4, 0]],
    4: [[-1.3, 2.8, 12.5], [-3.1, 2.1, 3.6]],
    5: [[-5, 6, 21], [-3.4, 2.4, 0]],
    6: [[-3.6, 5, 18.5], [-2.2, 2.2, 1]],
    7: [[-6, 8, 24], [-3.8, 2.6, 0]],
  };
  // what the avatars do on each click
  const MODE = { 2: 'idle', 3: 'idle', 4: 'think', 5: 'idle', 6: 'idle', 7: 'cheer' };

  let renderer, scene, camera, started = false, ready = false, uni = null, town = null, maya = null, mayaU = null, counselor = null;
  const builds = {}, pos = new THREE.Vector3(), look = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let shown = null, last = -1;

  function vivid(root) {
    const h = {};
    root.traverse(n => {
      if (!n.isMesh) return; n.castShadow = n.receiveShadow = true;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (!m || !m.color || m.userData.vivid) return; m.userData.vivid = true;
        m.color.getHSL(h); if (h.s > 0.06) m.color.setHSL(h.h, Math.min(1, h.s * 1.35 + 0.04), h.l * 0.93);
      });
    });
  }
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });

  // ---------- the island the buildings stand on ----------
  function buildTown() {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.6, 72), mat('#7ccf5a')); top.position.y = -0.3; top.receiveShadow = true;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(11, 9.4, 2.2, 72), mat('#c9a77a')); side.position.y = -1.7;
    const path = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), mat('#efe3c8')); path.rotation.x = -Math.PI / 2; path.position.set(1, 0.01, 3); path.receiveShadow = true;
    g.add(top, side, path);
    // a few trees round the edge, in the town's autumn colors
    const cols = ['#f08a3c', '#e8573f', '#f6b941', '#6fbf4a'];
    [[-8, -3], [-6.5, 4.5], [7.8, -4.5], [8.4, 2.5], [-3.5, -7.5], [4.5, -8], [-8.6, 0.8], [6.2, 6.6]].forEach(([x, z], i) => {
      const t = new THREE.Group(), trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 8), mat('#8a5a3c'));
      trunk.position.y = 0.55; const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 + (i % 3) * 0.2, 0), mat(cols[i % 4], { flatShading: true }));
      crown.position.y = 1.7; t.add(trunk, crown); t.position.set(x, 0, z); t.rotation.y = i; t.traverse(n => { if (n.isMesh) n.castShadow = true; }); g.add(t);
    });
    // a soft violet ring where she stands
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.28, 64), new THREE.MeshBasicMaterial({ color: '#8f6bff', transparent: true, opacity: 0.8, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(1.6, 0.02, 4.2); g.add(ring); g.userData.ring = ring;
    return g;
  }

  // ---------- the Universe of Majors ----------
  const HOME = [[-1.6, 1.25, 6.4], [0.6, 3.3, -12]];   // the Universe camera: low behind Maya, looking up into the sky
  function buildUniverse() {
    const g = new THREE.Group();
    const fields = ['Education', 'Arts and humanities', 'Social sciences', 'Business and law', 'Engineering and construction', 'Natural sciences and math', 'ICT', 'Agriculture and veterinary', 'Health and welfare', 'Services'];
    const cols = ['#A3A9FE', '#F48FB1', '#FFD27A', '#7FD6C2', '#FFB36B', '#8FC8FF', '#B79CFF', '#9BDB7E', '#FF9AA8', '#E6E1FF'];
    const PR = renderer.getPixelRatio();
    const starShader = () => new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPR: { value: PR }, uHi: { value: 0 }, uDim: { value: 0 } },
      vertexShader: `attribute float aSize; attribute float aSeed; attribute vec3 aColor; uniform float uTime, uPR, uHi, uDim; varying vec3 vCol; varying float vA;
        void main() { vec4 mv = modelViewMatrix * vec4(position * (1.0 + uHi * 0.16), 1.0);
          float tw = 0.72 + 0.28 * sin(uTime * (1.2 + aSeed * 2.3) + aSeed * 50.0);
          gl_PointSize = aSize * uPR * (300.0 / -mv.z) * (1.0 + uHi * 0.45); gl_Position = projectionMatrix * mv;
          vCol = aColor; vA = tw * (1.0 - uDim * 0.6); }`,
      fragmentShader: `varying vec3 vCol; varying float vA;
        void main() { vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;
          float core = smoothstep(0.32, 0.0, r), halo = pow(1.0 - r, 2.6) * 0.6, a = (core + halo) * vA;
          gl_FragColor = vec4(mix(vCol, vec3(1.0), core * 0.8) * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pointsOf = (n, place, sizeFn, colFn) => {
      const P = new Float32Array(n * 3), S = new Float32Array(n), D = new Float32Array(n), C = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i < n; i++) { const v = place(i); P.set([v.x, v.y, v.z], i * 3); S[i] = sizeFn(i); D[i] = Math.random(); c.set(colFn(i)); C.set([c.r, c.g, c.b], i * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(D, 1)); geo.setAttribute('aColor', new THREE.BufferAttribute(C, 3));
      const pts = new THREE.Points(geo, starShader()); pts.frustumCulled = false; return pts;
    };
    const sky = pointsOf(2600, () => { const th = Math.random() * Math.PI * 2, ph = Math.acos(1 - Math.random() * 1.1), r = 70 + Math.random() * 20; return new THREE.Vector3(Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r * 0.85 - 6, Math.sin(ph) * Math.sin(th) * r); },
      () => 0.12 + Math.pow(Math.random(), 3) * 0.55, () => ['#FFFFFF', '#DCD6FF', '#C9D8FF', '#FFE9D0'][(Math.random() * 4) | 0]);
    g.add(sky);
    // the ten fields, laid out between the copy and the record
    const cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 400); cam.position.set(...HOME[0]); cam.lookAt(...HOME[1]); cam.updateMatrixWorld();
    const ndc = [[-0.1, 0.5, 27], [0.1, 0.6, 29], [0.27, 0.74, 30], [0.12, 0.24, 22], [-0.12, 0.2, 26], [0.38, -0.36, 30], [-0.14, -0.08, 27], [0.4, -0.08, 28], [0.22, -0.24, 27], [0.02, -0.2, 26]];
    const centers = ndc.map(([x, y, d]) => { const v = new THREE.Vector3(x, y, 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().addScaledVector(v, d); });
    const quad = new THREE.PlaneGeometry(2, 2);
    const nebula = (col, sx, sy) => new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(col) }, uOpacity: { value: 0.16 }, uScale: { value: new THREE.Vector2(sx, sy) } },
      vertexShader: `uniform vec2 uScale; varying vec2 vUv; void main() { vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uScale; vUv = position.xy; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
        void main() { float r = length(vUv); float a = exp(-r * r * 4.2) * (1.0 - smoothstep(0.7, 1.0, r)) * uOpacity;
          a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 400.0; a = max(a, 0.0);
          gl_FragColor = vec4(uColor * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const careersPer = fields.map((_, k) => Math.floor(408 / 10) + (k < 408 % 10 ? 1 : 0)), majorsPer = fields.map((_, k) => Math.floor(114 / 10) + (k < 114 % 10 ? 1 : 0));
    const HI = 8;   // Health and welfare (Maya: medicine)
    const clusters = fields.map((f, k) => {
      const grp = new THREE.Group(); grp.position.copy(centers[k]); grp.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.4); g.add(grp);
      const spread = 1.85, gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      const careers = pointsOf(careersPer[k], () => new THREE.Vector3(gauss() * spread, gauss() * spread * 0.55, gauss() * spread), () => 0.45 + Math.random() * 0.4, () => cols[k]);
      const majorPos = [];
      const majors = pointsOf(majorsPer[k], i => { const a = i / majorsPer[k] * Math.PI * 2 + Math.random() * 0.4, r = 0.7 + Math.random() * 1.15, v = new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 1.0, Math.sin(a) * r); majorPos.push(v); return v; }, () => 1.15 + Math.random() * 0.5, () => cols[k]);
      grp.add(careers, majors);
      const lp = []; majorPos.forEach((v, i) => { const w = majorPos[(i + 1) % majorPos.length]; lp.push(v.x, v.y, v.z, w.x, w.y, w.z); });
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const lineM = new THREE.LineBasicMaterial({ color: cols[k], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); grp.add(new THREE.LineSegments(lg, lineM));
      const nebA = nebula(cols[k], 4, 4), nebB = nebula(cols[k], 2.8, 1.8), n1 = new THREE.Mesh(quad, nebA), n2 = new THREE.Mesh(quad, nebB); n2.position.set(0.9, 0.3, 0.4); n1.frustumCulled = n2.frustumCulled = false; grp.add(n1, n2);
      const anchor = new THREE.Object3D(); anchor.position.copy(centers[k]).add(new THREE.Vector3(0, 2.3, 0)); g.add(anchor);
      return { grp, mats: [careers.material, majors.material], lineM, nebA, nebB, anchor, hi: 0, want: k === HI ? 1 : 0, spin: 0.05 + Math.random() * 0.05 };
    });
    // the star she marks: marketing, in business and law
    const mkM = starShader(), mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute([0.8, 0.2, 0.6], 3)); mg.setAttribute('aSize', new THREE.Float32BufferAttribute([2.8], 1));
    mg.setAttribute('aSeed', new THREE.Float32BufferAttribute([0.3], 1)); mg.setAttribute('aColor', new THREE.Float32BufferAttribute([1, 0.92, 0.7], 3));
    const mk = new THREE.Points(mg, mkM); mk.frustumCulled = false; clusters[HI].grp.add(mk);
    const mkAnchor = new THREE.Object3D(); mkAnchor.position.set(0.8, 0.2, 0.6); clusters[HI].grp.add(mkAnchor);
    // her platform
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.12, 48), mat('#2C2560', { emissive: '#3A2C8C', emissiveIntensity: 0.5 })); plat.position.y = 0.06; g.add(plat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 8, 80), new THREE.MeshBasicMaterial({ color: '#9C84FF', toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.13; g.add(ring);
    const lights = new THREE.Group();
    const rim = new THREE.DirectionalLight('#b9a8ff', 2.2); rim.position.set(3, 6, -6); const key = new THREE.DirectionalLight('#ffffff', 1.1); key.position.set(-3, 5, 6);
    lights.add(rim, key, new THREE.HemisphereLight('#8c7cff', '#140c34', 0.6)); g.add(lights);
    return {
      g, fields, cols, clusters, mkAnchor, home: HOME,
      update(dt, t) {
        sky.material.uniforms.uTime.value = t;
        clusters.forEach(c => {
          c.hi += (c.want - c.hi) * Math.min(1, dt * 3);
          c.grp.rotation.y += dt * c.spin * (1 + c.hi * 1.5);
          c.mats.forEach(m => { m.uniforms.uTime.value = t; m.uniforms.uHi.value = c.hi; m.uniforms.uDim.value = 1 - c.hi; });
          c.lineM.opacity = 0.14 + c.hi * 0.45; const o = 0.26 + c.hi * 0.5; c.nebA.uniforms.uOpacity.value = o; c.nebB.uniforms.uOpacity.value = o * 0.8;
        });
        mkM.uniforms.uTime.value = t; mkM.uniforms.uHi.value = 0.8 + Math.sin(t * 4) * 0.2;
      },
    };
  }

  // HTML labels for the fields and her marked star (projected every frame)
  const labels = [...slide.querySelectorAll('.mj-uni-l')], mkLabel = slide.querySelector('.mj-uni-mk');

  async function start() {
    if (started) return; started = true;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    size();
    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
    camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 400);

    // the island, with its own light
    town = buildTown();
    const tl = new THREE.Group();
    const sun = new THREE.DirectionalLight('#fff3e2', 3); sun.position.set(-12, 22, 16); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
    tl.add(sun, new THREE.HemisphereLight('#ffffff', '#cfd8ff', 0.75)); const rim = new THREE.DirectionalLight('#b9a8ff', 0.8); rim.position.set(14, 10, -16); tl.add(rim);
    town.add(tl); scene.add(town);

    uni = buildUniverse(); scene.add(uni.g); uni.g.position.set(0, 300, 0);   // far above the island; only one shows at a time

    const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    await Promise.all(Object.entries(BUILD).map(async ([k, f]) => {
      const g = (await gltf.loadAsync('assets/models/game/' + f + '.glb')).scene;
      const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), s = Math.min(6.4 / sz.y, 7.5 / Math.max(sz.x, sz.z)), c = b.getCenter(new THREE.Vector3());
      const holder = new THREE.Group(); g.scale.setScalar(s); g.position.set(-c.x * s, -b.min.y * s, -c.z * s); holder.add(g);
      holder.position.set(-1.6, 0, -1.2); holder.visible = false; vivid(holder); town.add(holder); builds[k] = holder;
    }));
    [maya, mayaU, counselor] = await Promise.all([loadAvatar('assets/avatars/maya-world.json'), loadAvatar('assets/avatars/maya-world.json'), loadAvatar('assets/avatars/login-7.json')]);
    maya.group.scale.setScalar(1.6); maya.group.position.set(1.6, 0, 4.2); maya.group.rotation.y = -0.35; town.add(maya.group);
    counselor.group.scale.setScalar(1.75); counselor.group.position.set(3.9, 0, 3.4); counselor.group.rotation.y = -1.6; counselor.group.visible = false; town.add(counselor.group);
    mayaU.group.position.set(0, 0.12, 0); mayaU.group.rotation.y = Math.PI + 0.2; uni.g.add(mayaU.group);   // in the Universe she stands with her back to us, looking up
    ready = true; show(true);
  }

  function size() {
    if (!renderer) return;
    const k = document.getElementById('deck').getBoundingClientRect().width / W;
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1) * k);
    renderer.setSize(W, H, false);
  }
  window.addEventListener('resize', size);

  // set the scene, the camera and what the avatars do for the current click
  function show(jump) {
    if (!ready) return;
    const at = +slide.dataset.at || 0, place = PLACE[at] || null;
    slide.dataset.place = place || '';
    canvas.classList.toggle('ready', !!place);
    if (!place) return;
    const changed = place !== shown; shown = place;
    uni.g.visible = place === 'universe'; town.visible = place !== 'universe';
    Object.entries(builds).forEach(([k, b]) => { b.visible = k === place; });
    counselor.group.visible = place === 'counseling';
    maya.setMode(MODE[at] || 'idle'); counselor.setMode(at === 6 ? 'wave' : 'idle');
    if (at === 6) setTimeout(() => counselor && counselor.setMode('idle'), 1600);
    if (place === 'universe') {
      wantPos.set(...uni.home[0]).add(uni.g.position); wantLook.set(...uni.home[1]).add(uni.g.position);
    } else { const [p, l] = SHOT[at]; wantPos.set(...p); wantLook.set(...l); }
    if (jump || changed) {   // a new place starts a little further out and settles in
      pos.copy(wantPos).add(place === 'universe' ? new THREE.Vector3(0, -1.2, 2.5) : new THREE.Vector3(-2, 2.5, 5)); look.copy(wantLook);
    }
  }

  function sync() {
    const on = slide.classList.contains('is-active');
    if (on || (prev && prev.classList.contains('is-active'))) start();
    if (!on) { last = -1; return; }
    const at = +slide.dataset.at || 0;
    if (at !== last) { show(last === -1); last = at; }
  }
  const mo = new MutationObserver(sync);
  mo.observe(slide, { attributes: true, attributeFilter: ['class', 'data-at'] });
  if (prev) mo.observe(prev, { attributes: true, attributeFilter: ['class'] });
  sync();

  const v3 = new THREE.Vector3(), clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    if (!ready || !slide.classList.contains('is-active') || !shown || !PLACE[+slide.dataset.at || 0]) return;
    const e = 1 - Math.exp(-dt * 1.8);
    pos.lerp(wantPos, e); look.lerp(wantLook, e);
    const sway = Math.sin(t * 0.2) * (shown === 'universe' ? 0.15 : 0.5);
    camera.position.set(pos.x + sway, pos.y + Math.sin(t * 0.27) * 0.08, pos.z); camera.lookAt(look); camera.updateMatrixWorld();
    if (shown === 'universe') { uni.update(dt, t); mayaU.update(dt); }
    else { maya.update(dt); counselor.update(dt); town.userData.ring.material.opacity = 0.55 + Math.sin(t * 3) * 0.25; }
    renderer.render(scene, camera);
    if (shown === 'universe') {
      labels.forEach((l, i) => {
        const c = uni.clusters[i]; v3.copy(c.anchor.position).add(uni.g.position).project(camera);
        l.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px)`;
      });
      uni.mkAnchor.getWorldPosition(v3).project(camera);
      mkLabel.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px)`;
    }
  }
  loop();
}
