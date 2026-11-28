import * as THREE from 'three';
import { QUALITY } from './quality.js';
import {
  canvasTexture,
  glowTexture,
  rand,
} from './helpers.js';
import { rainStreakTexture, steamTexture, streakTexture } from './textures.js';
import { Ease } from './anim.js';

/* ------------------------------------------------------------------ *
 *  Rain, puddles, neon reflections and the general wet-night mood.
 * ------------------------------------------------------------------ */

function puddleTexture(seed = 1) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    let s = seed * 7331 + 17;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const cx = w * 0.5 + (rnd() - 0.5) * 30;
    const cy = h * 0.5 + (rnd() - 0.5) * 30;
    const blobs = 14;
    ctx.beginPath();
    for (let i = 0; i <= blobs; i++) {
      const a = (i / blobs) * Math.PI * 2;
      const rad = 0.62 + rnd() * 0.22;
      const x = cx + Math.cos(a) * w * 0.42 * rad;
      const y = cy + Math.sin(a) * h * 0.38 * rad;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const pa = ((i - 1) / blobs) * Math.PI * 2;
        const prad = 0.62 + rnd() * 0.22;
        const px = cx + Math.cos(pa) * w * 0.42 * prad;
        const py = cy + Math.sin(pa) * h * 0.38 * prad;
        ctx.quadraticCurveTo(px + (x - px) * 0.35, py + (y - py) * 0.35, x, y);
      }
    }
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const g = ctx.createRadialGradient(cx - 40, cy - 30, 10, cx, cy, w * 0.5);
    g.addColorStop(0, 'rgba(58,80,116,0.92)');
    g.addColorStop(0.55, 'rgba(31,48,76,0.94)');
    g.addColorStop(1, 'rgba(18,28,48,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // reflected soft glow smears
    const colors = ['rgba(255,205,120,0.42)', 'rgba(120,230,255,0.30)', 'rgba(255,120,180,0.24)', 'rgba(220,240,255,0.32)'];
    for (let i = 0; i < 8; i++) {
      const x = 40 + rnd() * (w - 80);
      const c = colors[Math.floor(rnd() * colors.length)];
      const lg = ctx.createLinearGradient(0, 0, 0, h);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.3 + rnd() * 0.2, c);
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x, 20, 4 + rnd() * 14, h - 40);
    }
    // faint ripple rings
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(205,235,255,${0.14 + rnd() * 0.14})`;
      ctx.lineWidth = 1.5 + rnd() * 2;
      ctx.beginPath();
      ctx.ellipse(cx + (rnd() - 0.5) * 130, cy + (rnd() - 0.5) * 130, 18 + rnd() * 60, 8 + rnd() * 26, rnd() * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // wet rim
    ctx.strokeStyle = 'rgba(180,215,250,0.42)';
    ctx.lineWidth = 4;
    ctx.stroke();
    // soften the very edge
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.48, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  });
}

export function buildWeather(scene, tl, ctx) {
  const root = new THREE.Group();
  root.name = 'weather';
  scene.add(root);

  const rainAmount = { value: 0 };
  let wetFade = 0;

  /* ----------------------------- puddles --------------------------- */

  const puddleMats = [1, 2, 3].map((seed) => new THREE.MeshBasicMaterial({
    map: puddleTexture(seed),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const puddleGeom = new THREE.PlaneGeometry(1, 1);
  const puddleDefs = [
    // sidewalk, y = 0.161
    { x: -3.15, z: 1.65, rx: 2.3, rz: 1.15, rot: 0.2, y: 0.161, seed: 0 },
    { x: -6.25, z: 0.85, rx: 1.15, rz: 0.62, rot: -0.35, y: 0.161, seed: 1 },
    { x: 2.85, z: 0.9, rx: 1.55, rz: 0.8, rot: 0.1, y: 0.161, seed: 2 },
    { x: 3.95, z: -4.3, rx: 1.05, rz: 0.75, rot: 0.6, y: 0.161, seed: 0 },
    { x: 3.6, z: -8.2, rx: 1.4, rz: 0.8, rot: -0.2, y: 0.161, seed: 1 },
    { x: -8.95, z: 0.15, rx: 0.75, rz: 0.95, rot: 0.1, y: 0.161, seed: 2 },
    { x: -8.4, z: -3.8, rx: 0.6, rz: 1.3, rot: 0.0, y: 0.161, seed: 0 },
    { x: 0.4, z: 3.55, rx: 1.8, rz: 0.75, rot: -0.15, y: 0.161, seed: 1 },
    // road, y = 0.052
    { x: 2.4, z: 5.7, rx: 2.0, rz: 0.95, rot: 0.1, y: 0.052, seed: 2 },
    { x: 2.5, z: 7.3, rx: 1.2, rz: 0.45, rot: 0.03, y: 0.054, seed: 1 },
    { x: 8.0, z: 2.05, rx: 0.65, rz: 1.1, rot: 0.02, y: 0.054, seed: 0 },
    { x: 8.3, z: 6.7, rx: 2.3, rz: 1.1, rot: -0.4, y: 0.052, seed: 0 },
    { x: 8.6, z: 0.3, rx: 1.35, rz: 1.85, rot: 0.2, y: 0.052, seed: 1 },
    { x: 7.5, z: -5.4, rx: 1.1, rz: 1.7, rot: 0.05, y: 0.052, seed: 2 },
    { x: -6.2, z: 7.3, rx: 2.4, rz: 1.0, rot: 0.3, y: 0.052, seed: 0 },
    { x: -0.2, z: 9.9, rx: 1.6, rz: 0.8, rot: -0.1, y: 0.052, seed: 1 },
  ];
  const puddles = [];
  for (const p of puddleDefs) {
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.rot;
    const m = new THREE.Mesh(puddleGeom, puddleMats[p.seed]);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(p.rx, p.rz, 1);
    m.renderOrder = 1;
    m.name = 'puddle-hit';
    g.add(m);
    root.add(g);
    puddles.push(p);
    ctx.addInteraction(m, (picked) => {
      const hp = picked.hit.point;
      splashAt(hp.x, hp.z, p.y + 0.002, Math.min(1.1, Math.max(0.35, Math.min(p.rx, p.rz) * 0.9)));
    });
  }

  // clickable puddles → concentric splash rings
  const splashPool = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd8edff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 26, 1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    mesh.renderOrder = 4;
    root.add(mesh);
    splashPool.push({ mesh, mat, active: false, t: 0, x: 0, z: 0, y: 0, size: 0.7 });
  }
  let splashCursor = 0;
  function splashAt(x, z, y, size = 0.6) {
    const slot = splashPool[splashCursor % splashPool.length];
    splashCursor++;
    slot.active = true;
    slot.t = 0;
    slot.x = x;
    slot.z = z;
    slot.y = y + 0.004;
    slot.size = size;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y + 0.004, z);
  }


  /* ------------------------ reflections / streaks ------------------ */

  const streakTex = streakTexture();
  const streakMats = [];

  function addStreak(x, z, w, l, color, opacity, rotY = 0, y = 0.166) {
    const mat = new THREE.MeshBasicMaterial({
      map: streakTex,
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    streakMats.push({ mat, target: opacity * 1.6 });
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    g.add(m);
    root.add(g);
    return g;
  }

  // storefront light ribbons spilling across the sidewalk
  addStreak(-2.6, 1.9, 0.95, 4.2, 0xffc476, 0.30, 0.04, 0.159);
  addStreak(-5.1, 1.6, 0.6, 3.3, 0xffd08a, 0.22, -0.15, 0.159);
  addStreak(-1.0, 1.2, 0.55, 3.2, 0x65e8d2, 0.26, 0.1, 0.159);
  addStreak(1.6, 0.9, 0.62, 3.3, 0xffd18c, 0.30, -0.1, 0.159);
  // vending machine glow
  addStreak(4.35, -5.8, 0.95, 3.4, 0x4fe3ff, 0.48, Math.PI / 2, 0.164);
  addStreak(4.2, -6.9, 0.6, 2.5, 0xffad7a, 0.28, Math.PI / 2, 0.164);
  addStreak(1.1, 1.15, 0.55, 3.2, 0x4fe2c8, 0.28, 0.1, 0.159);
  addStreak(-2.0, 0.9, 0.7, 2.8, 0xff7d6a, 0.16, -0.1, 0.159);
  addStreak(2.1, 0.7, 0.4, 2.0, 0x5cf0b0, 0.24, 0.25, 0.159);
  addStreak(4.6, 1.6, 0.35, 2.5, 0x6fe8d8, 0.18, 0.4, 0.159);
  addStreak(5.3, 3.3, 0.4, 2.6, 0xff5648, 0.22, 0.1, 0.159);
  // pylon sign
  addStreak(4.45, 1.25, 1.0, 3.9, 0xffdda2, 0.34, 0.36, 0.159);
  addStreak(4.05, 0.8, 0.45, 2.6, 0x5ff0da, 0.24, 0.42, 0.159);
  // window-band reflections reaching down the sidewalk
  for (let i = 0; i < 4; i++) {
    addStreak(-6.2 + i * 2.4, 2.1, 0.25, 3.2, i % 2 ? 0xffcf8d : 0xffe4b8, 0.05, -0.05 + i * 0.03, 0.159);
  }
  // strong reflections on the main puddles
  addStreak(-3.2, 1.8, 0.85, 3.4, 0xffd090, 0.34, 0.08, 0.163);
  addStreak(3.95, -4.3, 0.55, 2.2, 0x9feaff, 0.30, Math.PI / 2, 0.163);
  addStreak(-8.95, 0.2, 0.45, 2.0, 0xff9fc4, 0.24, 0.2, 0.163);
  addStreak(8.3, 6.7, 0.9, 2.8, 0xffdda6, 0.16, 0.3, 0.056);
  // street lamp
  addStreak(6.9, 2.4, 1.3, 4.5, 0xffc879, 0.40, 0.0, 0.055);
  addStreak(6.4, 4.1, 0.65, 3.0, 0xffd79a, 0.22, 0.2, 0.055);
  // pink neon from the snack bar
  addStreak(-9.05, 0.7, 0.75, 3.1, 0xff5fa2, 0.38, 0.45, 0.159);
  addStreak(-10.5, 1.3, 0.5, 2.0, 0xffa45c, 0.26, 0.1, 0.159);
  // crosswalk wet glints
  addStreak(2.6, 7.25, 3.2, 2.0, 0xcfe2ff, 0.10, 0.0, 0.055);
  addStreak(7.9, 1.95, 1.9, 2.8, 0xbfe4ff, 0.10, Math.PI / 2, 0.055);
  // cool sheen ribbons laid over the white paint
  addStreak(2.6, 7.2, 4.4, 2.2, 0xcfe4ff, 0.10, 0.0, 0.046);
  addStreak(8.05, 2.0, 2.0, 3.2, 0xbfe0ff, 0.10, Math.PI / 2, 0.046);
  // a few colored glows on road puddles
  addStreak(8.5, 6.95, 1.2, 2.6, 0xffddb0, 0.13, 0.4, 0.055);
  addStreak(-6.0, 7.6, 1.4, 2.8, 0xffe1ae, 0.10, 0.2, 0.055);

  // soft light pools on the wet ground
  const poolMats = [];
  function addPool(x, z, rx, rz, color, opacity, y = 0.163) {
    const mat = new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    poolMats.push({ mat, target: opacity });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(rx * 2, rz * 2, 1);
    m.position.set(x, y, z);
    m.renderOrder = 2;
    root.add(m);
  }
  addPool(-2.8, 2.0, 6.4, 3.0, 0xffd49a, 0.05, 0.159);
  addPool(4.35, -5.9, 2.3, 1.7, 0x7fe6ff, 0.18, 0.159);
  addPool(4.4, 1.2, 2.3, 1.9, 0xffe3b0, 0.10, 0.159);
  addPool(-9.2, 0.8, 1.5, 1.9, 0xff7fb4, 0.16, 0.159);
  addPool(7.3, 2.3, 3.0, 2.2, 0xffdfa8, 0.13, 0.055);
  // cool sky sheen across the wet asphalt
  const sheenRoadMat = new THREE.MeshBasicMaterial({
    map: streakTex,
    color: 0x8fa9cf,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  poolMats.push({ mat: sheenRoadMat, target: 0.14 });
  const sheenRoad = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), sheenRoadMat);
  sheenRoad.rotation.x = -Math.PI / 2;
  sheenRoad.position.set(0, 0.047, 0);
  sheenRoad.renderOrder = 1;
  root.add(sheenRoad);

  /* ------------------------------ rain ----------------------------- */

  const RAIN_COUNT = QUALITY.rainCount;
  const rainGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(RAIN_COUNT * 3);
  const speeds = new Float32Array(RAIN_COUNT);
  const sizes = new Float32Array(RAIN_COUNT);
  const phases = new Float32Array(RAIN_COUNT);
  for (let i = 0; i < RAIN_COUNT; i++) {
    positions[i * 3] = rand(-12.5, 12.5);
    positions[i * 3 + 1] = rand(0, 17);
    positions[i * 3 + 2] = rand(-12.5, 12.5);
    speeds[i] = rand(9, 16);
    sizes[i] = rand(0.08, 0.21);
    phases[i] = rand(0, 17);
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  rainGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  rainGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  rainGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const rainUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uScale: { value: 1000 },
    uMap: { value: rainStreakTexture() },
    uColor: { value: new THREE.Color(0xcfe2ff) },
  };
  const rainMat = new THREE.ShaderMaterial({
    uniforms: rainUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uScale;
      attribute float aSpeed;
      attribute float aSize;
      attribute float aPhase;
      varying float vFade;
      void main() {
        vec3 p = position;
        float fall = mod(p.y - uTime * aSpeed + aPhase, 17.0);
        p.y = fall;
        p.x += (17.0 - fall) * 0.018;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * uScale / max(0.2, -mv.z), 1.0, 46.0);
        gl_Position = projectionMatrix * mv;
        vFade = smoothstep(0.0, 1.4, fall) * (1.0 - smoothstep(14.0, 17.0, fall));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vFade;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        float a = t.a * uOpacity * vFade;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rain = new THREE.Points(rainGeo, rainMat);
  rain.frustumCulled = false;
  root.add(rain);

  /* --------------------------- rain ripples ------------------------ */

  const rippleGeom = new THREE.RingGeometry(0.72, 1.0, 22, 1);
  const rippleSpots = [];
  for (const p of puddles) {
    rippleSpots.push({ x: p.x, z: p.z, y: p.y + 0.004, r: Math.min(p.rx, p.rz) * 0.7 });
  }
  rippleSpots.push(
    { x: 2.6, z: 7.3, y: 0.056, r: 1.2 },
    { x: 8.0, z: 2.0, y: 0.056, r: 0.9 }
  );

  const ripples = [];
  const rippleRng = (() => {
    let s = 99;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  })();
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xcfe8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(rippleGeom, mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3;
    root.add(m);
    const spot = rippleSpots[Math.floor(rippleRng() * rippleSpots.length)];
    ripples.push({
      mesh: m,
      mat,
      phase: rippleRng(),
      speed: 0.55 + rippleRng() * 0.5,
      base: 0.16 + rippleRng() * 0.36,
      spot,
      last: -1,
      size: 0.5,
    });
  }

  /* --------------------------- steam ------------------------------ */

  const steamSprites = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.SpriteMaterial({
      map: steamTexture(),
      color: i % 2 ? 0xbcd2e8 : 0xe6eef4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(9.0 + (i % 3) * 0.12 - 0.12, 0.1 + i * 0.18, 6.1 + ((i * 2) % 3) * 0.1);
    sp.scale.set(0.45, 0.55, 1);
    root.add(sp);
    steamSprites.push({ sp, phase: i / 6 });
  }

  /* --------------------------- atmosphere -------------------------- */

  const mistSprites = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.SpriteMaterial({
      map: steamTexture(),
      color: 0x7f9dc8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const s = new THREE.Sprite(mat);
    s.scale.set(9 - i * 2, 4.5 - i, 1);
    s.position.set([3.2, -5.5, 0.5][i], 2.2 + i * 0.4, [2.8, 2.2, 8.0][i]);
    root.add(s);
    mistSprites.push(s);
  }

  /* --------------------------- animation --------------------------- */

  // puddles + reflections fade in when the rain starts
  tl.add({
    delay: 6.15,
    duration: 2.0,
    ease: Ease.outCubic,
    onUpdate(t) {
      wetFade = t;
      for (const m of puddleMats) m.opacity = 0.96 * t;
      for (const s of streakMats) s.mat.opacity = s.target * t;
      for (const p of poolMats) p.mat.opacity = p.target * t;
      for (const s of mistSprites) s.material.opacity = 0.045 * t;
    },
    onComplete() {
      for (const m of puddleMats) m.opacity = 0.96;
      for (const s of streakMats) s.mat.opacity = s.target;
      for (const p of poolMats) p.mat.opacity = p.target;
    },
  });
  let rainTarget = 0;
  tl.add({
    delay: 6.25,
    duration: 1.9,
    ease: Ease.outCubic,
    onUpdate(t) {
      rainTarget = t;
      rainUniforms.uOpacity.value = 0.34 * t;
      rainAmount.value = t;
    },
  });

  // update the point scale when the viewport changes
  function updateRainScale() {
    const hpx = ctx.renderer.domElement.height;
    rainUniforms.uScale.value = hpx / (2 * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)));
  }
  updateRainScale();
  window.addEventListener('resize', updateRainScale);

  const state = { rng: 12 };
  ctx.updaters.push((time, dt) => {
    rainUniforms.uTime.value = time;
    // gentle gusting
    if (rainTarget > 0) {
      rainUniforms.uOpacity.value = rainTarget * (0.29 + 0.04 * Math.sin(time * 0.9));
    }
    updateRainScale();

    for (const r of ripples) {
      const p = (time * r.speed + r.phase) % 1;
      if (p < r.last) {
        // new cycle, new spot
        state.rng = (state.rng * 1664525 + 1013904223) % 4294967296;
        const idx = Math.floor((state.rng / 4294967296) * rippleSpots.length);
        r.spot = rippleSpots[idx];
        r.base = 0.14 + ((state.rng % 100) / 100) * 0.34;
      }
      r.last = p;
      const s = r.base * (0.18 + p * 1.6);
      r.mesh.scale.set(s, s, 1);
      r.mesh.position.set(
        r.spot.x + Math.sin(time * 0.5 + r.phase * 9) * 0.15,
        r.spot.y,
        r.spot.z + Math.cos(time * 0.4 + r.phase * 7) * 0.12
      );
      r.mat.opacity = rainAmount.value * (1 - p) * (1 - p) * 0.20;
    }

    // click splash rings
    for (const sl of splashPool) {
      if (!sl.active) continue;
      sl.t += dt;
      const p = sl.t / 1.15;
      if (p >= 1) {
        sl.active = false;
        sl.mesh.visible = false;
        sl.mat.opacity = 0;
        continue;
      }
      const sc = sl.size * (0.18 + p * 1.9);
      sl.mesh.scale.set(sc, sc, 1);
      sl.mesh.position.set(sl.x, sl.y, sl.z);
      sl.mat.opacity = (1 - p) * (1 - p) * 0.6;
    }

    // manhole steam
    if (wetFade > 0) {
      for (const st of steamSprites) {
        const p = (time * 0.11 + st.phase) % 1;
        st.sp.position.y = 0.16 + p * 2.3;
        st.sp.position.x = 9.0 + Math.sin(time * 0.33 + st.phase * 8) * 0.22;
        st.sp.position.z = 6.1 + Math.cos(time * 0.27 + st.phase * 6) * 0.18;
        const sc = 0.5 + p * 1.8;
        st.sp.scale.set(sc, sc * 1.2, 1);
        st.sp.material.opacity = wetFade * (1 - p) * 0.075;
      }
    }

    // tiny breathing of the additive reflections
    if (wetFade > 0) {
      for (let i = 0; i < streakMats.length; i++) {
        const s = streakMats[i];
        s.mat.opacity = s.target * wetFade * (0.82 + 0.18 * Math.sin(time * 1.7 + i * 2.3));
      }
      for (const m of mistSprites) {
        m.material.opacity = 0.035 + 0.012 * Math.sin(time * 0.23 + m.position.x);
      }
    }
    mistSprites.forEach((m, i) => {
      m.position.x += Math.sin(time * 0.07 + i * 2) * 0.0015;
      m.position.y = 2.2 + i * 0.4 + Math.sin(time * 0.13 + i) * 0.06;
    });
  });

  return { root, rain, ripples, puddles };
}
