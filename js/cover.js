// Animated cover: a living starfield, seven golden lampstands circling a light,
// and drifting nebula. If media/cover.mp4 exists it plays full-screen instead.
import * as THREE from "three";

export function createCover(canvas, video) {
  tryVideo(video, canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const touchDevice = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touchDevice ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0); // transparent: the painted heaven shows through
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05040a, 0.018);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  camera.position.set(0, 1.2, 16);

  const glowTex = radialTexture("rgba(255,240,200,1)", "rgba(255,200,120,0)");

  // Stars
  const N = touchDevice ? 2600 : 5000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = 20 + Math.random() * 140, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(p) * Math.cos(t), r * Math.cos(p) * 0.6, r * Math.sin(p) * Math.sin(t) - 30], i * 3);
    c.setHSL(0.1 + Math.random() * 0.6, 0.4, 0.75 + Math.random() * 0.25);
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = Math.random();
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  sGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  sGeo.setAttribute("seed", new THREE.BufferAttribute(size, 1));
  const sMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed; uniform float uTime; uniform float uPR; varying vec3 vC; varying float vA;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
      vA = .45 + .55*sin(uTime*(.6+seed*2.)+seed*40.); gl_PointSize = (1.2+seed*2.6)*uPR*(90./-mv.z); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(vC, vA*smoothstep(.5,0.,d)); }`,
  });
  const stars = new THREE.Points(sGeo, sMat);
  scene.add(stars);

  // Nebula sprites
  const nebula = new THREE.Group();
  const hues = ["rgba(140,90,220,.55)", "rgba(232,180,100,.45)", "rgba(60,120,220,.45)", "rgba(200,60,80,.35)"];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.SpriteMaterial({ map: radialTexture(hues[i % hues.length], "rgba(0,0,0,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.16 });
    const s = new THREE.Sprite(m);
    s.position.set((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 24, -30 - Math.random() * 40);
    s.scale.setScalar(30 + Math.random() * 40);
    s.userData.speed = (Math.random() - 0.5) * 0.04;
    nebula.add(s);
  }
  scene.add(nebula);

  // Central light: "his countenance was as the sun shineth in his strength"
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.setScalar(4);
  core.material.opacity = 0.55;
  core.position.y = 0.4;
  scene.add(core);

  // Seven golden lampstands on a ring
  const ring = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b062, metalness: 1, roughness: 0.28, emissive: 0x2a1a04 });
  const flames = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.2, 12), gold);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.16, 24), gold);
    base.position.y = -1.1;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.3, 20, 1, true), gold);
    cup.position.y = 1.2;
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffc46a }));
    flame.position.y = 1.55; flame.scale.setScalar(1.4);
    const light = new THREE.PointLight(0xffb554, 6, 7, 2);
    light.position.y = 1.6;
    g.add(stem, base, cup, flame, light);
    g.position.set(Math.cos(a) * 6, -1.2, Math.sin(a) * 6);
    ring.add(g);
    flames.push(flame);
  }
  scene.add(ring);
  scene.add(new THREE.AmbientLight(0x6a5a8a, 0.6));

  // Rising embers
  const E = 400, ePos = new Float32Array(E * 3);
  for (let i = 0; i < E; i++) ePos.set([(Math.random() - 0.5) * 30, Math.random() * 20 - 8, (Math.random() - 0.5) * 20], i * 3);
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ size: 0.12, map: glowTex, color: 0xffd08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(embers);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const art = document.getElementById("cover-art");
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; } });
  // Phones: tilt the device to look around the heavens (gyroscope parallax).
  let tiltBase = null;
  const onTilt = (e) => {
    if (e.beta == null || e.gamma == null) return;
    tiltBase ??= { b: e.beta, g: e.gamma };
    const portrait = innerHeight >= innerWidth;
    const gx = portrait ? e.gamma - tiltBase.g : e.beta - tiltBase.b, gy = portrait ? e.beta - tiltBase.b : -(e.gamma - tiltBase.g);
    mouse.tx = Math.max(-0.5, Math.min(0.5, gx / 40));
    mouse.ty = Math.max(-0.5, Math.min(0.5, gy / 40));
  };
  const listenTilt = () => addEventListener("deviceorientation", onTilt);
  if (touchDevice && "DeviceOrientationEvent" in window) {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      // iOS asks permission, and only inside a tap: ask on the first touch of the cover.
      const sec = canvas.closest("section");
      const ask = (e) => {
        if (e.target.closest("button")) return; // the Enter button navigates away; don't prompt then
        sec.removeEventListener("touchend", ask);
        DeviceOrientationEvent.requestPermission().then((r) => r === "granted" && listenTilt()).catch(() => {});
      };
      sec?.addEventListener("touchend", ask);
    } else listenTilt();
  }
  addEventListener("orientationchange", () => { tiltBase = null; });

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 700 ? 70 : 55;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  let running = false, raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    raf = requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    sMat.uniforms.uTime.value = t;
    stars.rotation.y = t * 0.006;
    ring.rotation.y = t * 0.12;
    flames.forEach((f, i) => f.scale.setScalar(1.2 + Math.sin(t * 7 + i * 1.7) * 0.12 + Math.sin(t * 13 + i) * 0.06));
    core.scale.setScalar(4 + Math.sin(t * 0.8) * 0.4);
    nebula.children.forEach((s) => { s.material.rotation += s.userData.speed * 0.02; });
    const p = eGeo.attributes.position;
    for (let i = 0; i < E; i++) { let y = p.getY(i) + 0.01 + (i % 7) * 0.002; if (y > 12) y = -8; p.setY(i, y); }
    p.needsUpdate = true;
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
    camera.position.x = mouse.x * 3;
    camera.position.y = 1.2 - mouse.y * 1.5 + Math.sin(t * 0.3) * 0.2;
    camera.lookAt(0, 0.2, 0);
    // Parallax: the painting drifts against the 3D light so the heavens feel deep
    art?.style.setProperty("--px", mouse.x.toFixed(3)); art?.style.setProperty("--py", mouse.y.toFixed(3));
    renderer.render(scene, camera);
  }

  return {
    start() { if (!running) { running = true; clock.start(); resize(); frame(); } if (!video.hidden) video.play().catch(() => {}); },
    stop() { running = false; cancelAnimationFrame(raf); if (!video.hidden) video.pause(); },
  };
}

function radialTexture(inner, outer) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, (m) => parseFloat(m) * 0.5 + ")")); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Optional cover video / image: drop media/cover.mp4 (or cover.webm) to replace the animated cover.
async function tryVideo(video, canvas) {
  for (const src of ["media/cover.mp4", "media/cover.webm"]) {
    try {
      const r = await fetch(src, { method: "HEAD" });
      if (!r.ok) continue;
      video.src = src; video.hidden = false; video.autoplay = true;
      await video.play().catch(() => {});
      canvas.style.opacity = "0";
      return;
    } catch { /* not present */ }
  }
}
