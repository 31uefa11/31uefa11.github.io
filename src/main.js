import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { Timeline, Ease } from './anim.js';
import { QUALITY, pixelRatioFor } from './quality.js';
import { canvasTexture, glowTexture } from './helpers.js';
import { buildWorld } from './world.js';
import { buildStore } from './store.js';
import { buildEnvironment } from './environment.js';
import { buildProps } from './props.js';
import { buildWeather } from './weather.js';

const params = new URLSearchParams(window.location.search);
const STILL = params.has('still') || params.has('static');
const PAUSED = params.has('paused');

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  alpha: false,
});
let DPR = pixelRatioFor(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(DPR);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = QUALITY.exposure;
renderer.shadowMap.enabled = QUALITY.shadowEnabled;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = skyTexture();
scene.fog = new THREE.FogExp2(0x0c1828, 0.0155);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 180);
const DEFAULT_POS = new THREE.Vector3(15.4, 10.4, 21.2);
const DEFAULT_TARGET = new THREE.Vector3(-1.15, 1.55, -2.25);
camera.position.copy(DEFAULT_POS);

function skyTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const v = ctx.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#081120');
    v.addColorStop(0.35, '#0d1b30');
    v.addColorStop(0.7, '#162a44');
    v.addColorStop(1, '#1c3452');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    const r = ctx.createRadialGradient(w * 0.46, h * 0.52, 20, w * 0.46, h * 0.52, w * 0.52);
    r.addColorStop(0, 'rgba(80,132,190,0.44)');
    r.addColorStop(0.45, 'rgba(42,72,114,0.18)');
    r.addColorStop(1, 'rgba(4,7,13,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    const warm = ctx.createRadialGradient(w * 0.4, h * 0.72, 10, w * 0.4, h * 0.72, w * 0.4);
    warm.addColorStop(0, 'rgba(118,79,52,0.10)');
    warm.addColorStop(1, 'rgba(20,12,8,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    // vignette
    const e = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.78);
    e.addColorStop(0, 'rgba(0,0,0,0)');
    e.addColorStop(1, 'rgba(0,0,0,0.44)');
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, w, h);
  });
}

const controls = new OrbitControls(camera, canvas);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.72;
controls.enablePan = false;
// 滚轮朝鼠标所指的位置推进，而不是永远朝场景中心；聚焦小物件时更好用
controls.zoomToCursor = true;
controls.minDistance = 5.5;
controls.maxDistance = 40;
controls.minPolarAngle = 0.16;
controls.maxPolarAngle = 1.44;
controls.update();

/* ----------------------------- lighting --------------------------- */

const hemi = new THREE.HemisphereLight(0x6579ad, 0x141825, 0.62);
scene.add(new THREE.AmbientLight(0x33425c, 0.16));
scene.add(hemi);

const moon = new THREE.DirectionalLight(0xb8ccff, 1.55);
moon.position.set(15, 19, 11);
moon.target.position.set(-1.5, 0, -2.5);
moon.castShadow = true;
moon.shadow.mapSize.set(QUALITY.shadowMap, QUALITY.shadowMap);
moon.shadow.camera.left = -17;
moon.shadow.camera.right = 17;
moon.shadow.camera.top = 17;
moon.shadow.camera.bottom = -17;
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 55;
moon.shadow.bias = -0.0004;
moon.shadow.normalBias = 0.035;
moon.shadow.radius = QUALITY.shadowRadius;
scene.add(moon);
scene.add(moon.target);

const rimCool = new THREE.DirectionalLight(0x6fd8f0, 0.52);
rimCool.position.set(-9, 7, -16);
scene.add(rimCool);

// soft studio pool below the collectible base
const halo = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshBasicMaterial({
    map: glowTexture(),
    color: 0x375c8a,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
);
halo.rotation.x = -Math.PI / 2;
halo.position.y = -1.35;
scene.add(halo);

/* ----------------------------- content ---------------------------- */

const tl = new Timeline();
const interactionEntries = [];
const ctx = {
  scene,
  tl,
  updaters: [],
  addInteraction(target, handler) {
    const entry = { target, handler };
    target.userData.interactionEntry = entry;
    interactionEntries.push(entry);
    return entry;
  },
  say(object, text) {
    sayBunnyDialog(object, text);
  },
  lights: { hemi, moon, rimCool },
  bloom: null,
  camera,
  controls,
  renderer,
  STILL,
};

buildWorld(scene, tl);
buildEnvironment(scene, tl, ctx);
buildStore(scene, tl, ctx);
buildProps(scene, tl, ctx);
buildWeather(scene, tl, ctx);

/* --------------------------- postprocess -------------------------- */

const composer = new EffectComposer(renderer);
const MSAA = QUALITY.msaa;
composer.renderTarget1.samples = MSAA;
composer.renderTarget2.samples = MSAA;
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  QUALITY.bloomStrength,
  QUALITY.bloomRadius,
  QUALITY.bloomThreshold
);
composer.addPass(bloom);
const gradePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uTexel: { value: new THREE.Vector2(1 / (window.innerWidth * DPR), 1 / (window.innerHeight * DPR)) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 blur = (
        texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb +
        texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb
      ) * 0.25;
      c = max(vec3(0.0), c + (c - blur) * 0.15);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.10);
      vec3 cool = vec3(0.93, 0.98, 1.06);
      vec3 warm = vec3(1.035, 1.0, 0.97);
      c *= mix(cool, warm, smoothstep(0.08, 0.7, l));
      vec2 q = vUv - 0.5;
      float vig = smoothstep(0.92, 0.28, length(q));
      c *= mix(1.0, vig, 0.22);
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});
composer.addPass(gradePass);
composer.addPass(new OutputPass());
ctx.bloom = bloom;

/* ----------------------------- camera intro ----------------------- */

const intro = {
  active: false,
  done: false,
};

function applyPreset(name) {
  const presets = {
    default: [DEFAULT_POS, DEFAULT_TARGET],
    front: [new THREE.Vector3(-1.0, 5.2, 17.5), new THREE.Vector3(-1.8, 1.8, -4.2)],
    corner: [new THREE.Vector3(11.5, 5.6, 10.5), new THREE.Vector3(-0.5, 1.7, -3.4)],
    close: [new THREE.Vector3(4.2, 3.6, 5.6), new THREE.Vector3(-0.6, 1.5, -2.2)],
    top: [new THREE.Vector3(2.5, 27, 14.5), new THREE.Vector3(-1.2, 0, -2.2)],
    back: [new THREE.Vector3(-15.5, 8.5, 9.0), new THREE.Vector3(0.5, 1.6, -3.0)],
    wide: [new THREE.Vector3(26.5, 19.5, 31.0), new THREE.Vector3(-1.2, 2.2, -2.0)],
    hero: [new THREE.Vector3(15.4, 10.4, 21.2), new THREE.Vector3(-1.15, 1.55, -2.25)],
    hero2: [new THREE.Vector3(16.6, 11.1, 22.8), new THREE.Vector3(-1.2, 1.55, -2.1)],
    heroA: [new THREE.Vector3(13.8, 9.2, 18.9), new THREE.Vector3(-1.1, 1.5, -2.3)],
    heroB: [new THREE.Vector3(12.6, 8.1, 17.3), new THREE.Vector3(-1.0, 1.6, -2.6)],
    backleft: [new THREE.Vector3(-14.0, 9.0, -13.0), new THREE.Vector3(-0.5, 1.6, -3.0)],
    wet: [new THREE.Vector3(2.2, 1.35, 7.6), new THREE.Vector3(-2.4, 0.9, -1.4)],
    backfar: [new THREE.Vector3(-13.5, 12.0, -17.5), new THREE.Vector3(-0.8, 1.4, -2.2)],
    leftside: [new THREE.Vector3(-17.0, 8.0, 8.0), new THREE.Vector3(-1.0, 1.5, -2.5)],
    door: [new THREE.Vector3(3.4, 2.2, 3.8), new THREE.Vector3(0.25, 1.55, -3.2)],
    interior: [new THREE.Vector3(-2.2, 2.0, 3.1), new THREE.Vector3(-3.0, 1.25, -6.2)],
  };
  const p = presets[name] || presets.default;
  camera.position.copy(p[0]);
  controls.target.copy(p[1]);
  controls.update();
}

if (!STILL) {
  intro.active = true;
  const introStart = new THREE.Vector3(29.0, 22.0, 37.0);
  const introStartTarget = new THREE.Vector3(-1.0, 4.2, 0.0);
  camera.position.copy(introStart);
  controls.target.copy(introStartTarget);
  controls.update();
  tl.add({
    delay: 0.15,
    duration: 8.2,
    ease: Ease.inOutCubic,
    onUpdate(t) {
      if (!intro.active) return;
      camera.position.lerpVectors(introStart, DEFAULT_POS, t);
      controls.target.lerpVectors(introStartTarget, DEFAULT_TARGET, t);
    },
    onComplete() {
      if (intro.active) {
        intro.active = false;
        intro.done = true;
        startAutoSway();
      }
    },
  });
} else {
  intro.done = true;
  tl.finish();
  applyPreset(params.get('cam') || 'default');
}

const autoSway = { active: false, baseTheta: 0, basePhi: 0, t0: 0 };
let idleTimer = 0;
function currentSpherical() {
  const v = new THREE.Vector3().subVectors(camera.position, controls.target);
  return new THREE.Spherical().setFromVector3(v);
}
function startAutoSway() {
  if (STILL) return;
  // 用户凑近看细节时不要再自动轻摆，避免把镜头带进模型里
  if (camera.position.distanceTo(controls.target) < 12) return;
  const sph = currentSpherical();
  autoSway.baseTheta = sph.theta;
  autoSway.basePhi = sph.phi;
  autoSway.t0 = performance.now() * 0.001;
  autoSway.active = true;
}
function stopAutoSway() {
  autoSway.active = false;
}
controls.addEventListener('start', () => {
  intro.active = false;
  stopAutoSway();
  clearTimeout(idleTimer);
});
controls.addEventListener('end', () => {
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (tl.finished && !intro.active) startAutoSway();
  }, 7000);
});

tl.onDone = () => {
  if (!STILL) {
    intro.done = true;
    startAutoSway();
  }
};


/* --------------------------- interactions ------------------------- */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const activePointers = new Set();
let downInfo = null;
let dragging = false;
let hoverDirty = false;

function pick(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = interactionEntries
    .filter((entry) => entry.enabled !== false)
    .map((entry) => entry.target);
  const hits = raycaster.intersectObjects(targets, true);
  for (const hit of hits) {
    let o = hit.object;
    while (o && !o.userData.interactionEntry) o = o.parent;
    if (o) return { entry: o.userData.interactionEntry, hit };
  }
  return null;
}

function hoverAt(clientX, clientY) {
  if (!tl.finished || downInfo) return;
  const picked = pick(clientX, clientY);
  canvas.style.cursor = picked ? 'pointer' : '';
}

canvas.addEventListener('pointerdown', (e) => {
  activePointers.add(e.pointerId);
  if (activePointers.size > 1) {
    dragging = true;
    return;
  }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  downInfo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  dragging = false;
  canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('pointermove', (e) => {
  if (downInfo && e.pointerId === downInfo.id) {
    if (Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) > 6) dragging = true;
    return;
  }
  if (e.buttons) return;
  hoverDirty = true;
  hoverAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointerup', (e) => {
  const wasPrimary = downInfo && downInfo.id === e.pointerId;
  const moved = downInfo ? Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) : 999;
  const held = downInfo ? performance.now() - downInfo.t : 999;
  activePointers.delete(e.pointerId);
  const canClick = wasPrimary && !dragging && moved <= 6 && held <= 700 && activePointers.size === 0;
  if (canClick && tl.finished) {
    const picked = pick(e.clientX, e.clientY);
    if (picked) picked.entry.handler(picked);
    canvas.style.cursor = picked ? 'pointer' : '';
  } else {
    canvas.style.cursor = '';
  }
  downInfo = null;
  if (activePointers.size === 0) dragging = false;
});

canvas.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  if (downInfo && downInfo.id === e.pointerId) downInfo = null;
  if (activePointers.size === 0) dragging = false;
  canvas.style.cursor = '';
});

canvas.addEventListener('pointerleave', () => {
  if (!downInfo) canvas.style.cursor = '';
});

/* --------------------------- bunny dialog ------------------------- */

const bunnyDialogEl = document.getElementById('bunny-dialog');
const bunnyDialogTextEl = document.getElementById('bunny-dialog-text');
const bunnyDialog = {
  object: null,
  offset: 0.46,
  hideAt: 0,
  typeTimer: 0,
  hideTimer: 0,
};
const dialogAnchor = new THREE.Vector3();

function hideBunnyDialog() {
  bunnyDialog.object = null;
  bunnyDialog.hideAt = 0;
  clearInterval(bunnyDialog.typeTimer);
  bunnyDialog.typeTimer = 0;
  bunnyDialogEl.classList.remove('is-visible');
  clearTimeout(bunnyDialog.hideTimer);
  bunnyDialog.hideTimer = window.setTimeout(() => {
    if (!bunnyDialog.object) bunnyDialogEl.hidden = true;
  }, 240);
}

function sayBunnyDialog(object, text) {
  clearTimeout(bunnyDialog.hideTimer);
  bunnyDialog.object = object;
  bunnyDialog.hideAt = 0;
  bunnyDialogEl.hidden = false;
  // restart the pop-in even when the bubble is already on screen
  bunnyDialogEl.classList.remove('is-visible');
  void bunnyDialogEl.offsetWidth;
  bunnyDialogEl.classList.add('is-visible');
  bunnyDialogTextEl.textContent = '';
  clearInterval(bunnyDialog.typeTimer);
  const chars = Array.from(text);
  let shown = 0;
  bunnyDialog.typeTimer = window.setInterval(() => {
    shown += 1;
    bunnyDialogTextEl.textContent = chars.slice(0, shown).join('');
    if (shown >= chars.length) {
      clearInterval(bunnyDialog.typeTimer);
      bunnyDialog.typeTimer = 0;
      bunnyDialog.hideAt = performance.now() + 6500;
    }
  }, 55);
  updateBunnyDialog();
}

function updateBunnyDialog() {
  if (!bunnyDialog.object) return;
  if (bunnyDialog.hideAt && performance.now() > bunnyDialog.hideAt) {
    hideBunnyDialog();
    return;
  }
  bunnyDialog.object.getWorldPosition(dialogAnchor);
  dialogAnchor.y += bunnyDialog.offset;
  dialogAnchor.project(camera);
  const sx = (dialogAnchor.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-dialogAnchor.y * 0.5 + 0.5) * window.innerHeight;
  if (dialogAnchor.z > 1) {
    bunnyDialogEl.style.visibility = 'hidden';
    return;
  }
  bunnyDialogEl.style.visibility = '';
  const halfW = bunnyDialogEl.offsetWidth / 2 + 12;
  const above = bunnyDialogEl.offsetHeight + 22;
  bunnyDialogEl.style.left = `${Math.min(Math.max(sx, halfW), window.innerWidth - halfW)}px`;
  bunnyDialogEl.style.top = `${Math.min(Math.max(sy, above), window.innerHeight - 12)}px`;
}

/* ------------------------------- loop ----------------------------- */

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  DPR = pixelRatioFor(w, h);
  renderer.setPixelRatio(DPR);
  renderer.setSize(w, h);
  composer.setPixelRatio(DPR);
  composer.setSize(w, h);
  gradePass.uniforms.uTexel.value.set(1 / (w * DPR), 1 / (h * DPR));
});

const clock = new THREE.Clock();
let firstFrame = true;
let paused = PAUSED;

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  if (!paused) tl.update(dt);
  if (intro.active) controls.enabled = true;
  for (const u of ctx.updaters) u(time, dt);
  if (autoSway.active && !paused) {
    const sph = currentSpherical();
    const t = performance.now() * 0.001 - autoSway.t0;
    sph.theta = autoSway.baseTheta + Math.sin(t * 0.085) * 0.18;
    sph.phi = autoSway.basePhi + Math.sin(t * 0.061 + 1.2) * 0.012;
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  }
  controls.update();
  updateBunnyDialog();
  composer.render();
  if (firstFrame) {
    firstFrame = false;
    window.__APP.ready = true;
  }
  requestAnimationFrame(tick);
}

window.__APP = {
  ready: false,
  scene,
  camera,
  controls,
  renderer,
  composer,
  tl,
  ctx,
  intro,
  finishAssembly() {
    tl.finish();
    intro.active = false;
    stopAutoSway();
    applyPreset(params.get('cam') || 'default');
  },
  setCamera(name) {
    applyPreset(name);
    stopAutoSway();
  },
  setAutoRotate(v) {
    if (v) startAutoSway(); else stopAutoSway();
  },
  pickAt(x, y) {
    return pick(x, y)?.entry?.target?.name || null;
  },
  projectPoint(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  },
  interactionEntries,
  seek(t) {
    paused = true;
    stopAutoSway();
    tl.seek(t);
  },
  play() {
    paused = false;
  },
  pause() {
    paused = true;
  },
};

requestAnimationFrame(tick);
