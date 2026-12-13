// The 3D stage: loads GLB characters/scenes, frames them on a glowing altar,
// and keeps every model alive with a looping full-body idle.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { clone as skeletonClone } from "three/addons/utils/SkeletonUtils.js";

const FIT = 2.6; // world units the tallest side of every model is scaled to

export function createViewer(canvas, { onStatus, onTouch } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const touchDevice = matchMedia("(pointer: coarse)").matches;
  // Phones: cap the pixel ratio and shadow size so the GPU stays cool and the frame rate high.
  renderer.setPixelRatio(Math.min(devicePixelRatio, touchDevice ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 500);
  camera.position.set(1.8, 2.2, 9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.7;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.58;
  let front = false, sweep = 0.55;

  const accent = new THREE.Color("#e8c982");
  const accentTarget = accent.clone();

  // Lighting
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x1a1030, 0.7);
  const key = new THREE.DirectionalLight(0xfff0d6, 2.4);
  key.position.set(3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(touchDevice ? 1024 : 2048, touchDevice ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 });
  key.shadow.bias = -0.0005;
  const rim = new THREE.DirectionalLight(accent, 3.2);
  rim.position.set(-4, 3, -5);
  const under = new THREE.PointLight(accent, 6, 6, 2);
  under.position.set(0, 0.25, 0);
  scene.add(hemi, key, rim, under);

  // Altar floor: soft glowing disc with concentric runes
  const floorMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: accent }, uTime: { value: 0 }, uPulse: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uPulse; varying vec2 vUv;
      void main(){ vec2 p = vUv-.5; float r = length(p)*2.; float a = atan(p.y,p.x);
        float glow = smoothstep(1.,0.,r)*.35;
        float ring1 = smoothstep(.012,0.,abs(r-.62))*.9;
        float ring2 = smoothstep(.008,0.,abs(r-.7))*.6;
        float ticks = step(.82, fract(a*12./3.14159 + uTime*.05)) * smoothstep(.02,0.,abs(r-.66));
        float wave = smoothstep(.04,0.,abs(r - fract(uTime*.25)))*.25*(1.-r);
        float pulse = smoothstep(.06,0.,abs(r - uPulse))*(1.-uPulse)*1.5;
        float a1 = (glow + ring1 + ring2 + ticks + wave + pulse) * smoothstep(1.,.85,r);
        gl_FragColor = vec4(uColor*1.4, a1); }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  const shadowCatcher = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.ShadowMaterial({ opacity: 0.45 }));
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher, floor);

  // Halo behind the figure
  const haloTex = glowTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: accent, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  halo.scale.setScalar(5.2);
  halo.position.set(0, 1.5, -1.6);
  scene.add(halo);

  // Rising motes
  const M = 260, mPos = new Float32Array(M * 3), mSeed = new Float32Array(M);
  for (let i = 0; i < M; i++) { const r = 0.6 + Math.random() * 3.4, a = Math.random() * Math.PI * 2; mPos.set([Math.cos(a) * r, Math.random() * 4, Math.sin(a) * r], i * 3); mSeed[i] = Math.random(); }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  const motes = new THREE.Points(mGeo, new THREE.PointsMaterial({ size: 0.05, map: haloTex, color: accent, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  scene.add(motes);

  // Loaders
  const draco = new DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/");
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map(); // url -> Promise<gltf>

  const stageRoot = new THREE.Group();
  scene.add(stageRoot);
  let current = null; // { pivot, mixer, idle }
  let token = 0;
  let pulse = 1;
  const camGoal = { pos: new THREE.Vector3(0, 1.6, 6.5), target: new THREE.Vector3(0, 1.2, 0), active: false };

  function load(url) {
    if (!cache.has(url)) {
      cache.set(url, new Promise((res, rej) => loader.load(url, res, (e) => {
        if (e.lengthComputable) onStatus?.({ type: "progress", value: e.loaded / e.total });
      }, rej)));
      cache.get(url).catch(() => cache.delete(url));
    }
    return cache.get(url);
  }

  // opts.still: show the model without the procedural idle (for set pieces like a throne).
  async function show(url, label, opts = {}) {
    const my = ++token;
    onStatus?.({ type: "loading", url });
    let object, clips = [], placeholder = false;
    try {
      const gltf = await load(url);
      if (my !== token) return;
      object = skeletonClone(gltf.scene);
      clips = gltf.animations || [];
    } catch (err) {
      if (my !== token) return;
      object = makeRelic(accentTarget);
      placeholder = true;
    }
    // opts.freeze: skip the model's baked clip (it distorts the face); keep only the gentle whole-body breath.
    swapIn(object, opts.freeze ? [] : clips, placeholder, !!opts.still && !placeholder, !!opts.freeze);
    setBackdrop(opts.backdrop || null);
    // opts.front: a one-sided diorama. Sweep across its open face instead of orbiting to the back.
    // opts.arc (degrees): sweep this total arc across the front instead (e.g. 180 = side to side).
    front = (!!opts.front || !!opts.arc) && !placeholder;
    const half = opts.arc ? THREE.MathUtils.degToRad(opts.arc / 2) : 0;
    sweep = opts.arc ? half : 0.55;
    controls.minAzimuthAngle = front ? -(opts.arc ? half : 1.05) : -Infinity;
    controls.maxAzimuthAngle = front ? (opts.arc ? half : 1.05) : Infinity;
    onStatus?.({ type: placeholder ? "missing" : "ready", url, label, clips: clips.map((c) => c.name) });
  }

  // opts.backdrop: a set piece standing on the ground behind the figure (e.g. the seven golden lampstands).
  // { url, width (world units), z (how far behind the figure its centre sits) }
  let backdrop = null, backdropKey = "";
  async function setBackdrop(bd) {
    const k = bd ? JSON.stringify(bd) : "";
    if (k === backdropKey) return;
    backdropKey = k;
    if (backdrop) { const old = backdrop; old.userData.leaving = performance.now(); backdrop = null; setTimeout(() => stageRoot.remove(old), 700); }
    if (!bd) return;
    let gltf;
    try { gltf = await load(bd.url); } catch { return; }
    if (k !== backdropKey) return;
    const obj = gltf.scene.clone(true);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = measure(obj), size = box.getSize(new THREE.Vector3());
    obj.scale.multiplyScalar((bd.width || 6) / Math.max(size.x, 1e-4));
    measure(obj, box);
    const c = box.getCenter(new THREE.Vector3());
    obj.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
    const holder = new THREE.Group();
    holder.add(obj);
    holder.position.z = -(bd.z ?? 1.4);
    holder.rotation.y = bd.turn || 0;
    holder.scale.setScalar(0.001);
    holder.userData = { backdrop: true, born: performance.now() };
    stageRoot.add(holder);
    backdrop = holder;
  }

  function swapIn(object, clips, placeholder, still = false, freeze = false) {
    const old = current;
    if (old) {
      old.leaving = performance.now();
    }
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.frustumCulled = false; }
    });

    // Normalize: stand the model on the altar, centred, at a consistent height.
    const box = measure(object);
    const size = box.getSize(new THREE.Vector3());
    const scale = FIT / Math.max(size.y, size.x * 0.85, size.z * 0.85, 1e-4);
    object.scale.multiplyScalar(scale);
    measure(object, box);
    const center = box.getCenter(new THREE.Vector3());
    object.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    const h = box.max.y - box.min.y;
    const hitBox = box.clone().translate(new THREE.Vector3(-center.x, -box.min.y, -center.z));

    const breath = new THREE.Group(); // procedural idle lives here
    breath.add(object);
    const pivot = new THREE.Group();
    pivot.add(breath);
    pivot.scale.setScalar(0.001);
    stageRoot.add(pivot);

    const mixer = new THREE.AnimationMixer(object);
    let hasClip = false;
    if (clips.length) {
      const clip = clips.find((c) => /idle|breath|stand|loop/i.test(c.name)) || clips[0];
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.6).play();
      hasClip = true;
    }
    const bones = hasClip || freeze ? [] : collectBones(object);

    current = { pivot, breath, mixer, hasClip, still, bones, h, placeholder, born: performance.now(), object, hitBox, kick: 0 };
    if (old) setTimeout(() => dispose(old), 700);

    // Frame the camera on the new model
    // Fit both height and width, so long/wide models (a scroll, a winged figure) aren't cropped.
    const wide = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const radius = Math.max(h, wide / (1.1 * camera.aspect), FIT * 0.6);
    const dist = radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 0.8 ? 1.12 : 1.0);
    camGoal.target.set(0, h * 0.42, 0);
    camGoal.pos.set(dist * 0.28, h * 0.62, dist);
    camGoal.active = true;
    controls.minDistance = radius * 0.5;
    controls.maxDistance = dist * 3;
    halo.position.y = h * 0.62;
    pulse = 0;
  }

  function dispose(entry) {
    stageRoot.remove(entry.pivot);
    entry.mixer.stopAllAction();
    // Geometry/materials of real models are shared with the cached glTF; only dispose the placeholder's.
    if (entry.placeholder) entry.pivot.traverse((o) => {
      o.geometry?.dispose();
      [].concat(o.material || []).forEach((m) => m.dispose());
    });
  }

  // ---- idle animation ----
  const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  function updateIdle(entry, t, dt) {
    entry.mixer.update(dt);
    if (entry.hasClip || entry.still) return;
    // Full-body procedural idle: breathing, weight shift, gentle hover.
    const b = entry.breath;
    const s = Math.sin(t * 1.6);
    b.scale.set(1 + s * 0.006, 1 + s * 0.012, 1 + s * 0.006);
    b.rotation.z = Math.sin(t * 0.55) * 0.018;
    b.rotation.x = Math.sin(t * 0.8 + 1) * 0.01;
    b.position.y = (Math.sin(t * 1.1) * 0.5 + 0.5) * 0.04 * entry.h * (entry.placeholder ? 4 : 1);
    for (const bone of entry.bones) {
      const k = bone.userData.idle;
      tmpE.set(
        Math.sin(t * k.f + k.p) * k.x,
        Math.sin(t * k.f * 0.7 + k.p) * k.y,
        Math.sin(t * k.f * 0.9 + k.p + 1) * k.z,
      );
      bone.quaternion.copy(bone.userData.rest).multiply(tmpQ.setFromEuler(tmpE));
    }
    if (entry.placeholder) entry.object.userData.tick?.(t);
  }

  function collectBones(root) {
    const out = [];
    root.traverse((o) => {
      if (!o.isBone) return;
      const n = o.name.toLowerCase();
      let k = null;
      if (/spine|chest|torso/.test(n)) k = { x: 0.025, y: 0.01, z: 0.01, f: 1.6, p: 0 };
      else if (/neck/.test(n)) k = { x: 0.03, y: 0.06, z: 0.01, f: 0.5, p: 0.4 };
      else if (/head/.test(n)) k = { x: 0.04, y: 0.12, z: 0.02, f: 0.35, p: 0.8 };
      else if (/shoulder|clavicle/.test(n)) k = { x: 0.0, y: 0.0, z: 0.03, f: 1.6, p: 0.2 };
      else if (/upperarm|upper_arm|arm\b|arm[._]?[lr]|leftarm|rightarm/.test(n)) k = { x: 0.04, y: 0.02, z: 0.03, f: 0.8, p: n.includes("r") ? 0 : Math.PI };
      else if (/forearm|lowerarm/.test(n)) k = { x: 0.05, y: 0, z: 0, f: 0.8, p: 0.5 };
      else if (/hips|pelvis/.test(n)) k = { x: 0.0, y: 0.03, z: 0.02, f: 0.55, p: 0 };
      else if (/tail|wing/.test(n)) k = { x: 0.08, y: 0.1, z: 0.06, f: 0.9, p: Math.random() * 6 };
      if (k) { o.userData.rest = o.quaternion.clone(); o.userData.idle = k; out.push(o); }
    });
    return out;
  }

  // ---- touch: click a figure and it answers with light (and, in app.js, sound) ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPt = new THREE.Vector3();
  function pick(e) {
    if (!current || current.placeholder) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectBox(current.hitBox, hitPt)) return null;
    // Burst where the ray passes closest to the model's heart, not on the box surface.
    const c = current.hitBox.getCenter(new THREE.Vector3());
    return ray.ray.closestPointToPoint(c, new THREE.Vector3()).lerp(c, 0.35);
  }
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener("pointerup", (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), held = performance.now() - down.t;
    down = null;
    if (moved > (e.pointerType === "touch" ? 12 : 6) || held > 500) return; // that was an orbit drag, not a touch
    const p = pick(e);
    if (!p) return;
    current.kick = 1;
    pulse = 0;
    burst(p);
    onTouch?.({ point: p });
  });
  let hoverRaf = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons || hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; canvas.classList.toggle("can-touch", !!pick(e)); });
  });

  const bursts = [];
  function burst(at) {
    const N = 70, pos = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) {
      pos.set([at.x, at.y, at.z], i * 3);
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.6 + Math.random() * 1.6);
      v.y = Math.abs(v.y) * 0.8 + 0.3;
      vel.push(v);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.09, map: haloTex, color: accent.clone().lerp(new THREE.Color(1, 1, 1), 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: accent.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    flare.position.copy(at);
    scene.add(pts, flare);
    bursts.push({ pts, flare, vel, life: 0 });
  }
  function updateBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      const k = b.life / 1.6, p = b.pts.geometry.attributes.position;
      b.vel.forEach((v, j) => { v.multiplyScalar(1 - dt * 1.8); v.y += dt * 0.25; p.setXYZ(j, p.getX(j) + v.x * dt, p.getY(j) + v.y * dt, p.getZ(j) + v.z * dt); });
      p.needsUpdate = true;
      b.pts.material.opacity = 1 - k;
      b.flare.scale.setScalar(0.4 + k * 3.2);
      b.flare.material.opacity = Math.max(0, 0.9 - k * 1.6);
      if (k >= 1) { scene.remove(b.pts, b.flare); b.pts.geometry.dispose(); b.pts.material.dispose(); b.flare.material.dispose(); bursts.splice(i, 1); }
    }
  }

  // ---- loop ----
  let shiftX = 0; // px the figure is nudged left so it isn't hidden behind the scripture panel
  let shiftY = 0; // px the figure is lifted so it stays above the phone's bottom sheet
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (shiftX || shiftY) camera.setViewOffset(w, h, shiftX, shiftY, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  controls.addEventListener("start", () => { camGoal.active = false; });
  let orbitAnim = null;
  const UP = new THREE.Vector3(0, 1, 0);
  const clock = new THREE.Clock();
  let running = false, raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    accent.lerp(accentTarget, 0.04);
    rim.color.copy(accent); under.color.copy(accent); halo.material.color.copy(accent); motes.material.color.copy(accent);
    floorMat.uniforms.uTime.value = t;
    pulse = Math.min(pulse + dt * 0.7, 1);
    floorMat.uniforms.uPulse.value = pulse;
    under.intensity = 6 + (1 - pulse) * 30;
    halo.material.opacity = 0.45 + Math.sin(t * 0.9) * 0.1 + (1 - pulse) * 0.5;

    const p = mGeo.attributes.position;
    for (let i = 0; i < M; i++) { let y = p.getY(i) + dt * (0.15 + mSeed[i] * 0.35); if (y > 4.5) y = 0; p.setY(i, y); }
    p.needsUpdate = true;
    motes.rotation.y = t * 0.03;

    updateBursts(dt);
    const now = performance.now();
    for (const child of [...stageRoot.children]) {
      const entry = child === current?.pivot ? current : null;
      if (child.userData.backdrop) {
        if (child.userData.leaving) { child.scale.multiplyScalar(0.86); continue; }
        child.scale.setScalar(easeOutBack(Math.min((now - child.userData.born) / 1100, 1)));
        continue;
      }
      if (entry) {
        const k = Math.min((now - entry.born) / 900, 1);
        entry.kick = Math.max(0, entry.kick - dt * 1.6);
        child.scale.setScalar(easeOutBack(k) * (1 + Math.sin(entry.kick * 14) * entry.kick * 0.035));
        updateIdle(entry, t, dt);
      } else {
        child.scale.multiplyScalar(0.86);
        child.position.y += dt * 2;
      }
    }

    if (camGoal.active) {
      // Time-based glide so framing lands even at low frame rates; auto-rotate pauses meanwhile.
      const k = 1 - Math.exp(-dt * 4);
      camera.position.lerp(camGoal.pos, k);
      controls.target.lerp(camGoal.target, k);
      if (camera.position.distanceTo(camGoal.pos) < 0.02) camGoal.active = false;
    }
    if (orbitAnim) { // a scripted camera swing (guided tour)
      const step = Math.sign(orbitAnim.left) * Math.min(Math.abs(orbitAnim.left), orbitAnim.rate * dt);
      orbitAnim.left -= step;
      camera.position.sub(controls.target).applyAxisAngle(UP, step).add(controls.target);
      if (Math.abs(orbitAnim.left) < 1e-4) orbitAnim = null;
    }
    const spin = controls.autoRotate;
    if (front) {
      const az = controls.getAzimuthalAngle();
      if (az > sweep - 0.02) controls.autoRotateSpeed = Math.abs(controls.autoRotateSpeed);
      else if (az < -sweep + 0.02) controls.autoRotateSpeed = -Math.abs(controls.autoRotateSpeed);
    }
    if (camGoal.active) controls.autoRotate = false;
    controls.update();
    controls.autoRotate = spin;
    renderer.render(scene, camera);
  }

  return {
    show,
    setAccent(hex) { accentTarget.set(hex); },
    setAutoRotate(v) { controls.autoRotate = v; },
    reset() { camGoal.active = true; },
    setShift(px, py = 0) {
      if (px === shiftX && py === shiftY) return;
      shiftX = px; shiftY = py; resize();
    },
    async showFile(file) {
      const url = URL.createObjectURL(file);
      cache.delete(url);
      await show(url, file.name);
    },
    // Guided tour hooks: where the figure sits on screen, a scripted orbit, and a scripted touch.
    figurePoint() {
      if (!current || current.placeholder) return null;
      const c = current.hitBox.getCenter(new THREE.Vector3());
      c.y = current.hitBox.min.y + (current.hitBox.max.y - current.hitBox.min.y) * 0.55;
      const v = c.project(camera), r = canvas.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    orbit(rad, seconds = 2) { camGoal.active = false; orbitAnim = { left: rad, rate: Math.abs(rad) / seconds }; },
    touch() {
      if (!current || current.placeholder) return false;
      const c = current.hitBox.getCenter(new THREE.Vector3());
      current.kick = 1; pulse = 0; burst(c); onTouch?.({ point: c });
      return true;
    },
    get bornAt() { return current && !current.placeholder ? current.born : 0; },
    get ready() { return !!current && !current.placeholder && performance.now() - current.born > 900; },
    start() { if (running) return; running = true; clock.getDelta(); resize(); frame(); },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}

// Bounding box that is correct for rigged (skinned) models too: their cached box is
// computed from the skeleton, which must be posed before measuring.
function measure(object, box = new THREE.Box3()) {
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (o.isSkinnedMesh) { o.skeleton.update(); o.boundingBox = null; }
  });
  return box.setFromObject(object);
}

function easeOutBack(x) { const c1 = 1.4, c3 = c1 + 1; return x >= 1 ? 1 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

function glowTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Shown until a GLB is added for a vision: a slowly turning relic of light.
function makeRelic(color) {
  const g = new THREE.Group();
  const c = color.clone();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0x111018, metalness: 1, roughness: 0.15, emissive: c, emissiveIntensity: 0.6, flatShading: true }));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.5 }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  glow.scale.setScalar(3);
  const rings = [0, 1, 2].map((i) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.25 + i * 0.22, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7 - i * 0.18 }));
    r.rotation.set(Math.PI / 2 + i * 0.5, i * 0.8, 0);
    return r;
  });
  const inner = new THREE.Group();
  inner.add(core, shell, glow, ...rings);
  inner.position.y = 1.4;
  g.add(inner);
  // invisible stand so the box has a floor and full height
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.01, 2.6, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
  stand.position.y = 1.3;
  g.add(stand);
  g.userData.tick = (t) => {
    core.rotation.set(t * 0.3, t * 0.4, 0);
    shell.rotation.set(-t * 0.15, t * 0.2, t * 0.1);
    rings.forEach((r, i) => { r.rotation.z = t * (0.2 + i * 0.15) * (i % 2 ? -1 : 1); });
    glow.scale.setScalar(3 + Math.sin(t * 2) * 0.25);
  };
  return g;
}
