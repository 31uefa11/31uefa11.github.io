import * as THREE from 'three';
import {
  addOutline,
  addOutlineDeep,
  basic,
  box,
  canvasTexture,
  cylinder,
  glowSprite,
  glowTexture,
  makeHitBox,
  group,
  JP_FONT,
  plane,
  roundRect,
  shadowMesh,
  toon,
  tubeBetween,
} from './helpers.js';
import {
  bikeParkTexture,
  bulletinTexture,
  parkSignTexture,
  posterTexture,
  pylonTexture,
  streetSignTexture,
  vendingTexture,
} from './textures.js';
import { Ease, makeFlicker, pop, rise } from './anim.js';

const SIDEWALK = 0.15;

function grainLocal(ctx, w, h, seed) {
  let s = seed * 131;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.012 + rnd() * 0.03})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function vendingSideTexture(variant) {
  const warm = variant === 1;
  return canvasTexture(512, 900, (ctx, w, h) => {
    ctx.fillStyle = warm ? '#f0e6d8' : '#eef5f6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = warm ? '#7e241c' : '#0f5c64';
    ctx.fillRect(0, 0, w, 260);
    ctx.fillStyle = '#fff4de';
    ctx.textAlign = 'center';
    ctx.font = `800 92px ${JP_FONT}`;
    ctx.fillText('HOSHI', w / 2, 138);
    ctx.font = `600 36px ${JP_FONT}`;
    ctx.fillStyle = 'rgba(255,244,222,0.85)';
    ctx.fillText(warm ? 'COFFEE' : 'DRINK', w / 2, 196);
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath();
    ctx.arc(w / 2, 360, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = warm ? '#7e241c' : '#0f5c64';
    ctx.font = `700 58px ${JP_FONT}`;
    ctx.fillText('24', w / 2, 380);
    ctx.font = `600 24px ${JP_FONT}`;
    ctx.fillText('HOURS', w / 2, 416);
    ctx.fillStyle = 'rgba(20,50,58,0.16)';
    for (let i = 0; i < 6; i++) ctx.fillRect(30, 500 + i * 54, w - 60, 14);
    ctx.fillStyle = warm ? '#7e241c' : '#0f5c64';
    ctx.font = `700 30px ${JP_FONT}`;
    ctx.fillText(warm ? 'HOT & COLD' : 'COLD BEVERAGE', w / 2, 850);
    grainLocal(ctx, w, h, variant + 61);
  });
}

function binLabelTexture(text, sub, color = '#2e6b5b') {
  return canvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f7f3e8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#fff8e8';
    ctx.textAlign = 'center';
    ctx.font = `800 26px ${JP_FONT}`;
    ctx.fillText(text, w / 2, 32);
    ctx.fillStyle = '#3b4a4a';
    ctx.font = `500 18px ${JP_FONT}`;
    ctx.fillText(sub, w / 2, 96);
    ctx.strokeStyle = 'rgba(60,80,80,0.3)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  });
}

function pedestrianTexture() {
  return canvasTexture(192, 288, (ctx, w, h) => {
    ctx.fillStyle = '#161b22';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3b444f';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // red man
    ctx.fillStyle = '#ff5448';
    ctx.beginPath();
    ctx.arc(w / 2, 62, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w / 2 - 15, 86, 30, 62);
    ctx.strokeStyle = '#ff5448';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, 148);
    ctx.lineTo(w / 2 - 22, 190);
    ctx.moveTo(w / 2 + 10, 148);
    ctx.lineTo(w / 2 + 22, 190);
    ctx.moveTo(w / 2 - 12, 105);
    ctx.lineTo(w / 2 - 32, 136);
    ctx.moveTo(w / 2 + 12, 105);
    ctx.lineTo(w / 2 + 32, 136);
    ctx.stroke();
    // green man dim
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#7cf7a2';
    ctx.beginPath();
    ctx.arc(w / 2, 212, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w / 2 - 12, 230, 24, 34);
    ctx.globalAlpha = 1;
  });
}

function bannerTexture() {
  return canvasTexture(256, 768, (ctx, w, h) => {
    ctx.fillStyle = '#f2ead6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c7e77';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = '#173a4a';
    ctx.textAlign = 'center';
    ctx.font = `800 72px ${JP_FONT}`;
    const chars = [...'星町商店会'];
    chars.forEach((c, i) => ctx.fillText(c, w / 2, 130 + i * 108));
    ctx.fillStyle = '#1c7e77';
    ctx.beginPath();
    ctx.arc(w / 2, h - 90, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2ead6';
    ctx.font = `800 44px ${JP_FONT}`;
    ctx.fillText('星', w / 2, h - 74);
  });
}

function mirrorTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.38, h * 0.32, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#dff2ff');
    g.addColorStop(0.25, '#88a9c4');
    g.addColorStop(0.6, '#3b5a6e');
    g.addColorStop(1, '#1c2a36');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
    ctx.fill();
    // reflected street shapes
    ctx.fillStyle = 'rgba(255,236,190,0.35)';
    ctx.fillRect(56, 120, 70, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(130, 196);
    ctx.lineTo(180, 150);
    ctx.lineTo(214, 196);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff8a4c';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 9, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function makeBicycle(frameColor = 0x3f7f7a, accent = 0xefe5d0) {
  const g = new THREE.Group();
  const tire = toon(0x22252b);
  const rim = toon(0xb8c1ca);
  const frameMat = toon(frameColor);
  const dark = toon(0x2b3037);
  const cream = toon(accent);

  const wheel = (x) => {
    const wg = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.026, 6, 22), tire);
    wg.add(tyre);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.008, 4, 22), rim);
    wg.add(r);
    for (let i = 0; i < 4; i++) {
      const spoke = box(0.008, 0.55, 0.008, rim, 0, 0, 0);
      spoke.rotation.z = (i * Math.PI) / 4;
      wg.add(spoke);
    }
    const hub = cylinder(0.035, 0.035, 0.06, dark, 8);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);
    wg.position.set(x, 0.33, 0);
    return wg;
  };
  g.add(wheel(-0.55), wheel(0.56));

  const pts = {
    rear: [-0.55, 0.33, 0],
    crank: [-0.02, 0.36, 0],
    seat: [-0.18, 0.82, 0],
    head: [0.38, 0.78, 0],
    front: [0.56, 0.33, 0],
  };
  const tube = (a, b, r = 0.023, m = frameMat) => g.add(tubeBetween(a, b, r, m, 4, 6));
  tube(pts.rear, pts.crank);
  tube(pts.crank, pts.seat);
  tube(pts.seat, pts.head);
  tube(pts.head, pts.crank);
  tube(pts.seat, pts.rear);
  tube(pts.crank, pts.rear);
  tube(pts.head, pts.front, 0.02);
  tube([0.38, 0.78, 0], [0.36, 0.96, 0], 0.02);
  // handlebar
  const hb = cylinder(0.02, 0.02, 0.42, dark, 6);
  hb.rotation.x = Math.PI / 2;
  hb.position.set(0.35, 0.97, 0);
  g.add(hb);
  for (const z of [-0.19, 0.19]) {
    const grip = cylinder(0.03, 0.03, 0.09, dark, 6);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.35, 0.97, z);
    g.add(grip);
  }
  // seat
  const seat = box(0.26, 0.06, 0.12, dark, -0.2, 0.88, 0);
  g.add(seat);
  g.add(tubeBetween([-0.18, 0.82, 0], [-0.2, 0.88, 0], 0.018, dark));
  // fenders
  for (const [x, start] of [[-0.55, Math.PI * 0.1], [0.56, Math.PI * 0.1]]) {
    const f = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 4, 14, Math.PI * 0.78), frameMat);
    f.position.set(x, 0.33, 0);
    f.rotation.z = start;
    g.add(f);
  }
  // basket
  const basket = new THREE.Group();
  basket.position.set(0.57, 0.86, 0);
  basket.add(box(0.3, 0.24, 0.34, cream, 0, 0, 0));
  for (let i = 0; i < 4; i++) {
    basket.add(box(0.31, 0.012, 0.35, dark, 0, -0.1 + i * 0.065, 0));
  }
  g.add(basket);
  // rack
  g.add(box(0.36, 0.03, 0.18, dark, -0.72, 0.62, 0));
  g.add(tubeBetween([-0.55, 0.33, 0], [-0.72, 0.6, 0], 0.012, dark));
  // kickstand
  g.add(tubeBetween([-0.56, 0.33, 0.03], [-0.68, 0.02, 0.16], 0.012, dark));
  // chain guard
  g.add(box(0.44, 0.08, 0.02, frameMat, -0.28, 0.4, 0.07));
  // dynamo light
  g.add(box(0.07, 0.06, 0.06, cream, 0.54, 0.58, 0));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 8), basic(0xffedb8));
  lens.position.set(0.578, 0.58, 0);
  lens.rotation.y = Math.PI / 2;
  g.add(lens);
  // rear reflector
  g.add(box(0.03, 0.06, 0.09, toon(0xe35b48), -0.87, 0.55, 0));
  return g;
}

function makeUmbrella(color, clear = false) {
  const g = new THREE.Group();
  const fabric = clear
    ? new THREE.MeshToonMaterial({
        color: 0xdff1ff,
        gradientMap: toon(0xffffff).gradientMap,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      })
    : toon(color);
  const shaft = cylinder(0.012, 0.012, 0.95, toon(0x4a5058), 5);
  shaft.position.y = 0.5;
  g.add(shaft);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.095, 0.58, 10, 1, true), fabric);
  canopy.position.y = 0.68;
  g.add(canopy);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 6), toon(0x303640));
  tip.position.y = 1.02;
  g.add(tip);
  // curved handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 4, 10, Math.PI), toon(0x5a3b2e));
  handle.position.set(0.06, 0.03, 0);
  handle.rotation.z = Math.PI;
  g.add(handle);
  // ribs
  for (let i = 0; i < 4; i++) {
    const rib = box(0.008, 0.58, 0.008, clear ? toon(0xeaf6ff) : toon(color), 0, 0.68, 0);
    rib.rotation.z = 0.16;
    rib.rotation.y = (i * Math.PI) / 4;
    g.add(rib);
  }
  return g;
}


function makeVendCan(color) {
  const g = new THREE.Group();
  const body = cylinder(0.058, 0.058, 0.13, toon(color), 12);
  g.add(body);
  const band = cylinder(0.06, 0.06, 0.04, toon(0xf5f0e4), 12);
  g.add(band);
  const top = cylinder(0.061, 0.061, 0.012, toon(0xcbd4d9), 12);
  top.position.y = 0.071;
  g.add(top);
  const bottom = cylinder(0.059, 0.059, 0.01, toon(0x9fa9ae), 10);
  bottom.position.y = -0.07;
  g.add(bottom);
  return g;
}

function makeBunny(variant = 0) {
  const g = new THREE.Group();
  const bodyMat = toon(variant ? 0xf0aec2 : 0xf2ddb9);
  const cream = toon(0xfbf4e6);
  const pink = toon(0xe27b98);
  const dark = toon(0x222329);
  const bowMat = toon(variant ? 0x6fc0df : 0xefa049);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), bodyMat);
  body.position.y = 0.115;
  body.scale.set(1, 1.08, 0.9);
  g.add(body);
  addOutline(body, 0.005);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), cream);
  belly.position.set(0, 0.115, 0.058);
  belly.scale.set(1, 1.02, 0.48);
  g.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), bodyMat);
  head.position.set(0, 0.245, 0.008);
  g.add(head);
  addOutline(head, 0.005);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.095, 4, 8), bodyMat);
    ear.position.set(side * 0.041, 0.348, 0);
    ear.rotation.z = -side * 0.16;
    g.add(ear);
    addOutline(ear, 0.0045);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), pink);
    inner.position.set(side * 0.044, 0.35, 0.014);
    inner.rotation.z = -side * 0.16;
    g.add(inner);
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), bodyMat);
    arm.position.set(side * 0.078, 0.145, 0.02);
    arm.scale.set(0.85, 1.15, 0.8);
    g.add(arm);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 6), bodyMat);
    foot.position.set(side * 0.048, 0.035, 0.05);
    foot.scale.set(1, 0.7, 1.15);
    g.add(foot);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), dark);
    eye.position.set(side * 0.027, 0.26, 0.069);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), pink);
  nose.position.set(0, 0.228, 0.079);
  g.add(nose);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), cream);
  tail.position.set(0, 0.1, -0.08);
  g.add(tail);
  // little neck bow
  const bow = new THREE.Group();
  bow.position.set(0, 0.182, 0.063);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 6), bowMat);
    loop.scale.set(1.2, 0.7, 0.45);
    loop.position.x = side * 0.024;
    bow.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), bowMat);
  bow.add(knot);
  g.add(bow);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.016, 6, 14), toon(variant ? 0x65b7d5 : 0xef9548));
  scarf.position.set(0, 0.19, 0.005);
  scarf.rotation.x = Math.PI / 2;
  g.add(scarf);
  g.scale.setScalar(1.0);
  return g;
}

export function buildProps(scene, tl, ctx) {
  const root = new THREE.Group();
  root.name = 'props';
  scene.add(root);

  const metal = toon(0x7d858f);
  const darkMetal = toon(0x303741);
  const whiteSteel = toon(0xe3e7e8);
  const pointLights = [];
  const flickers = [];

  /* ============================ pylon sign ======================== */

  const pylon = new THREE.Group();
  pylon.name = 'pylon';
  pylon.position.set(4.5, SIDEWALK, 0.35);
  pylon.rotation.y = 0.36;
  const pyBase = box(1.15, 0.28, 0.8, toon(0x4d535e), 0, 0.14, 0);
  pylon.add(pyBase);
  pylon.add(box(0.92, 0.1, 0.62, toon(0x717985), 0, 0.32, 0));
  const pyPole = box(0.28, 1.35, 0.28, darkMetal, 0, 1.05, 0);
  pylon.add(pyPole);
  const faceMat = new THREE.MeshBasicMaterial({ map: pylonTexture() });
  const sidePanelMat = toon(0x15595b);
  const pyBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 3.05, 0.26),
    [sidePanelMat, sidePanelMat, sidePanelMat, sidePanelMat, faceMat, faceMat.clone()]
  );
  pyBox.position.set(0, 3.13, 0);
  pyBox.castShadow = true;
  pylon.add(pyBox);
  addOutline(pyBox, 0.016);
  pylon.add(box(1.1, 0.09, 0.34, toon(0x313a44), 0, 4.7, 0));
  pylon.add(box(1.1, 0.12, 0.34, toon(0x313a44), 0, 1.57, 0));
  pylon.add(box(1.16, 0.05, 0.4, basic(0xfff1d2), 0, 4.64, 0));
  pylon.add(box(0.03, 2.9, 0.03, basic(0x6fe8d8), 0.53, 3.13, 0.11));
  pylon.add(box(0.03, 2.9, 0.03, basic(0x6fe8d8), -0.53, 3.13, 0.11));
  const pyGlow1 = glowSprite(0xffeccb, 3.4, 0.16);
  pyGlow1.position.set(0, 3.5, 0.45);
  pylon.add(pyGlow1);
  const pyGlow2 = glowSprite(0xffeccb, 3.4, 0.16);
  pyGlow2.position.set(0, 3.5, -0.45);
  pylon.add(pyGlow2);
  root.add(pylon);
  rise(tl, pylon, { delay: 5.2, duration: 1.0, from: -2.5, ease: Ease.outBack });
  const pylonHit = makeHitBox(1.25, 3.2, 0.8, 0, 3.13, 0.15);
  pylonHit.name = 'hitPylon';
  pylon.add(pylonHit);
  let pylonBurst = 0;
  ctx.addInteraction(pylonHit, () => { pylonBurst = 2.2; });
  const pylonLight = new THREE.PointLight(0xffdfaa, 0, 5.5, 2);
  pylonLight.position.set(4.5, 2.0, 0.55);
  scene.add(pylonLight);
  pointLights.push(pylonLight);

  /* ============================= vending ========================== */

  const vending = new THREE.Group();
  vending.name = 'vending';
  root.add(vending);
  const vendMats = [];
  const vendStates = [];
  let vendBurst = 0;

  function machine(z, variant, delay) {
    const g = new THREE.Group();
    g.position.set(2.95, SIDEWALK, z);
    const body = box(0.78, 1.9, 1.05, variant === 0 ? toon(0xe8eef0) : toon(0xece1d3), 0, 0.95, 0);
    body.castShadow = true;
    g.add(body);
    g.add(box(0.84, 0.14, 1.1, toon(0x333b44), 0, 1.97, 0));
    g.add(box(0.82, 0.03, 1.06, basic(0xcff6ff), 0, 1.91, 0));
    const frontMat = new THREE.MeshBasicMaterial({ map: vendingTexture(variant) });
    vendMats.push(frontMat);
    const front = plane(0.96, 1.72, frontMat, 0.394, 0.98, 0);
    front.rotation.y = Math.PI / 2;
    front.renderOrder = 3;
    g.add(front);
    // physical trim / dispenser lip
    g.add(box(0.05, 1.86, 0.08, darkMetal, 0.4, 0.98, -0.505));
    g.add(box(0.05, 1.86, 0.08, darkMetal, 0.4, 0.98, 0.505));
    g.add(box(0.08, 0.2, 0.84, toon(0x272d34), 0.41, 0.22, 0));
    g.add(box(0.1, 0.03, 0.72, basic(0x7ed8ef), 0.44, 1.02, 0));
    // coin box side detail
    g.add(box(0.05, 0.5, 0.3, darkMetal, 0.06, 1.25, 0.55));
    // decorated sides (both visible from different angles)
    const sideMat = new THREE.MeshBasicMaterial({ map: vendingSideTexture(variant) });
    for (const zz of [-1, 1]) {
      const side = plane(0.74, 1.7, sideMat, 0, 0.98, zz * 0.532);
      if (zz < 0) side.rotation.y = Math.PI;
      g.add(side);
      g.add(box(0.82, 0.08, 0.05, basic(variant === 0 ? 0xbdf3ff : 0xffd2a1), 0, 1.84, zz * 0.56));
    }
    g.rotation.y = -0.1;
    // feet
    for (const zz of [-0.35, 0.35]) {
      g.add(box(0.1, 0.08, 0.12, darkMetal, 0.3, 0.04, zz));
      g.add(box(0.1, 0.08, 0.12, darkMetal, -0.3, 0.04, zz));
    }
    const glow = glowSprite(variant === 0 ? 0x9deaff : 0xffcaa0, 2.4, 0.14);
    glow.scale.set(2.2, 3.0, 1);
    glow.position.set(0.62, 1.15, 0);
    g.add(glow);
    // up to seven cans accumulate, then a bunny plush on the eighth tap
    const canPalette = variant === 0
      ? [0x3f7fc0, 0xd9b94e, 0xd9544c, 0x4b9660, 0xf1ede2, 0x8a5ea8, 0xe07f3f]
      : [0xb54a39, 0x6b3d2a, 0xd5b48a, 0x8a5a3c, 0xe9dfc8, 0x3f5c48, 0xc46a4a];
    const landing = [
      { x: 0.58, z: -0.30, y: 0.065, rz: 0, ry: 0.2 },
      { x: 0.58, z: 0.00, y: 0.065, rz: 0, ry: -0.15 },
      { x: 0.58, z: 0.30, y: 0.065, rz: 0, ry: 0.35 },
      { x: 0.78, z: -0.24, y: 0.061, rz: 1.45, ry: 0.1 },
      { x: 0.78, z: 0.24, y: 0.061, rz: -1.5, ry: -0.1 },
      { x: 0.78, z: 0.00, y: 0.061, rz: 1.5, ry: 0.4 },
      { x: 0.68, z: -0.14, y: 0.063, rz: -1.5, ry: 0.25 },
    ];
    const cans = [];
    for (let i = 0; i < 7; i++) {
      const mesh = makeVendCan(canPalette[i]);
      mesh.name = `vendCan-${variant}-${i}`;
      mesh.visible = false;
      g.add(mesh);
      cans.push({ mesh, falling: false, t: 0, target: landing[i] });
    }
    const rabbit = makeBunny(variant);
    rabbit.name = 'rabbitPlush-' + variant;
    rabbit.visible = false;
    const rabbitHit = makeHitBox(0.4, 0.52, 0.4, 0, 0.2, 0);
    rabbitHit.name = 'hitBunny-' + variant;
    rabbit.add(rabbitHit);
    g.add(rabbit);
    const vendState = {
      cans,
      rabbit,
      next: 0,
      rabbitDropped: false,
      rabbitFalling: false,
      rabbitT: 0,
    };
    const rabbitEntry = ctx.addInteraction(rabbit, () => {
      if (!vendState.rabbitDropped || vendState.rabbitFalling) return;
      ctx.say(rabbit, '我是Bunny u，你闭上眼睛我就来到你身边啦！');
    });
    rabbitEntry.enabled = false;
    vendState.rabbitEntry = rabbitEntry;
    vendStates.push(vendState);
    const vendHit = makeHitBox(0.95, 2.0, 1.08, 0.06, 1.0, 0);
    vendHit.name = 'hitVending-' + variant;
    g.add(vendHit);
    ctx.addInteraction(vendHit, () => {
      if (vendState.next < 7) {
        const item = vendState.cans[vendState.next];
        vendState.next++;
        item.falling = true;
        item.t = 0;
        item.mesh.visible = true;
        item.mesh.position.set(0.52, 0.82, 0.12);
        item.mesh.rotation.set(0, 0, 0);
      } else if (!vendState.rabbitDropped) {
        vendState.rabbitDropped = true;
        vendState.rabbitFalling = true;
        vendState.rabbitT = 0;
        vendState.rabbit.visible = true;
        vendState.rabbit.position.set(0.52, 0.96, 0.1);
        vendState.rabbit.rotation.set(0, -Math.PI / 2 + 0.35, 0.22);
      }
      vendBurst = 1.15;
    });
    vending.add(g);
    rise(tl, g, { delay, duration: 0.9, from: -1.8, ease: Ease.outBack });
    return g;
  }
  machine(-6.85, 0, 5.1);
  machine(-5.65, 1, 5.22);

  // recycle bin between machines
  const recBin = cylinder(0.2, 0.23, 0.62, toon(0xdde5e7), 10);
  recBin.position.set(3.3, SIDEWALK + 0.31, -7.55);
  root.add(recBin);
  root.add(box(0.3, 0.06, 0.3, toon(0x4e8a63), 3.3, SIDEWALK + 0.64, -7.55));
  pop(tl, recBin, { delay: 5.45, duration: 0.5, from: 0.05 });

  // vending floor glow
  const vendGlowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.6),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: 0x9de8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  vendGlowPlane.rotation.x = -Math.PI / 2;
  vendGlowPlane.position.set(3.9, 0.158, -6.2);
  root.add(vendGlowPlane);

  const vendLight = new THREE.PointLight(0xa8e8ff, 0, 5.2, 2);
  vendLight.position.set(3.85, 1.15, -6.2);
  scene.add(vendLight);
  pointLights.push(vendLight);

  // wall sign above vending
  const wallSign = plane(1.6, 0.5, new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 160, (c, w, h) => {
      c.fillStyle = '#f7eedb';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1c7e77';
      c.fillRect(0, 0, 16, h);
      c.fillStyle = '#173a4a';
      c.textAlign = 'center';
      c.font = `900 66px ${JP_FONT}`;
      c.fillText('HOSHI MART', w / 2 + 8, 88);
      c.fillStyle = '#1c7e77';
      c.font = `600 26px ${JP_FONT}`;
      c.fillText('DRINK ・ ICE ・ COFFEE', w / 2 + 8, 130);
    }),
  }), 2.53, 2.55, -7.0);
  wallSign.rotation.y = Math.PI / 2;
  root.add(wallSign);
  pop(tl, wallSign, { delay: 5.4, duration: 0.5, from: 0.2 });

  /* ============================ bicycles ========================== */

  const bikeA = makeBicycle(0x3f7f7a, 0xf0e6ce);
  bikeA.position.set(-6.35, SIDEWALK + 0.02, 1.15);
  bikeA.rotation.y = -1.1;
  bikeA.rotation.z = -0.06;
  root.add(bikeA);
  shadowMesh(bikeA, true, true);

  const bikeB = makeBicycle(0xd07a64, 0xf5edda);
  bikeB.position.set(-9.15, SIDEWALK + 0.02, 0.25);
  bikeB.rotation.y = 1.32;
  bikeB.rotation.z = 0.05;
  root.add(bikeB);
  shadowMesh(bikeB, true, true);

  rise(tl, bikeA, { delay: 5.55, duration: 0.9, from: -0.7, ease: Ease.outBack });
  rise(tl, bikeB, { delay: 5.7, duration: 0.9, from: -0.7, ease: Ease.outBack });

  // bicycle parking paint + sign
  const paintGroup = new THREE.Group();
  const paintMat = new THREE.MeshBasicMaterial({ color: 0xc2cad6 });
  for (let i = 0; i < 4; i++) {
    const line = plane(0.08, 1.35, paintMat, -7.25 + i * 0.58, 0.158, 1.35);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = -0.62;
    paintGroup.add(line);
  }
  // small arcs at slot heads
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 3, 12, Math.PI), paintMat);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = 0.5;
    arc.position.set(-7.25 + i * 0.58 + 0.34, 0.159, 0.78);
    paintGroup.add(arc);
  }
  root.add(paintGroup);
  paintGroup.visible = false;
  tl.add({
    delay: 5.35,
    duration: 0.6,
    onStart() { paintGroup.visible = true; },
    onUpdate(t) { paintGroup.scale.setScalar(0.3 + 0.7 * t); },
    onComplete() { paintGroup.scale.setScalar(1); },
  });

  const bikeSignGroup = new THREE.Group();
  bikeSignGroup.position.set(-4.95, SIDEWALK, 2.15);
  const bsp = cylinder(0.035, 0.035, 2.1, metal, 6);
  bsp.position.y = 1.05;
  bikeSignGroup.add(bsp);
  const bs = plane(0.72, 0.45, new THREE.MeshBasicMaterial({ map: bikeParkTexture() }), 0, 1.95, 0.02);
  bikeSignGroup.add(bs);
  bikeSignGroup.add(box(0.78, 0.5, 0.05, darkMetal, 0, 1.95, -0.02));
  root.add(bikeSignGroup);
  pop(tl, bikeSignGroup, { delay: 5.6, duration: 0.6, from: 0.05 });

  /* ============================== bins ============================ */

  const bins = new THREE.Group();
  const binDefs = [
    { x: -2.15, label: 'かん・びん', sub: 'CANS / BOTTLES', color: '#2f6f8f' },
    { x: -2.73, label: 'ペットボトル', sub: 'PET BOTTLES', color: '#3f7f4b' },
    { x: -3.31, label: 'もえるゴミ', sub: 'BURNABLE', color: '#a8653e' },
  ];
  for (const bd of binDefs) {
    const g = new THREE.Group();
    g.position.set(bd.x, SIDEWALK, -0.6);
    const body = cylinder(0.23, 0.2, 0.62, toon(0xdfe5e6), 12);
    body.position.y = 0.31;
    g.add(body);
    const lid = cylinder(0.24, 0.24, 0.06, toon(bd.color), 12);
    lid.position.y = 0.65;
    g.add(lid);
    g.add(box(0.2, 0.035, 0.15, toon(0x2f3a43), 0, 0.66, 0.02));
    const label = plane(0.3, 0.2, new THREE.MeshBasicMaterial({ map: binLabelTexture(bd.label, bd.sub, bd.color) }), 0, 0.38, 0.205);
    g.add(label);
    bins.add(g);
  }
  // drink cartons / cups / bottles beside the bins
  const litter = new THREE.Group();
  const kraft = toon(0xab8357);
  const kraftDark = toon(0x7d5d3d);
  const litterX = -1.35;
  const litterZ = -0.28;
  const drinkBox = box(0.64, 0.24, 0.43, kraft, litterX, SIDEWALK + 0.13, litterZ);
  litter.add(drinkBox);
  litter.add(box(0.6, 0.02, 0.39, toon(0x3b3026), litterX, SIDEWALK + 0.25, litterZ));
  litter.add(box(0.66, 0.07, 0.01, toon(0x2f6f8f), litterX, SIDEWALK + 0.16, litterZ + 0.218));
  litter.add(box(0.66, 0.04, 0.01, toon(0xd4b37a), litterX, SIDEWALK + 0.11, litterZ + 0.218));
  // cans and bottles poking out of the open carton
  const litterColors = [0xd9544c, 0x3f7fc0, 0xd9b94e, 0x4b9660, 0xf1ede2];
  for (let i = 0; i < 6; i++) {
    const cx = litterX - 0.22 + (i % 3) * 0.21;
    const cz = litterZ - 0.1 + Math.floor(i / 3) * 0.18;
    const isBottle = i === 1 || i === 4;
    if (isBottle) {
      const bottle = cylinder(0.045, 0.055, 0.25, toon(0xa8d8e6, { transparent: true, opacity: 0.7 }), 8);
      bottle.position.set(cx, SIDEWALK + 0.32, cz);
      bottle.rotation.z = 0.12;
      litter.add(bottle);
      const cap = cylinder(0.035, 0.035, 0.035, toon(0xe6edf0), 8);
      cap.position.set(cx - 0.02, SIDEWALK + 0.46, cz);
      litter.add(cap);
    } else {
      const can = cylinder(0.052, 0.052, 0.15, toon(litterColors[i % litterColors.length]), 8);
      can.position.set(cx, SIDEWALK + 0.28, cz);
      can.rotation.z = (i % 2 ? -1 : 1) * 0.08;
      litter.add(can);
      const lip = cylinder(0.053, 0.053, 0.012, toon(0xcfd7db), 8);
      lip.position.set(cx, SIDEWALK + 0.36, cz);
      litter.add(lip);
    }
  }
  // a second small carton and loose cans
  const box2 = box(0.38, 0.18, 0.3, kraftDark, -1.88, SIDEWALK + 0.1, -0.72);
  litter.add(box2);
  litter.add(box(0.34, 0.02, 0.26, toon(0x3b3026), -1.88, SIDEWALK + 0.19, -0.72));
  for (let i = 0; i < 2; i++) {
    const can = cylinder(0.052, 0.052, 0.15, toon(i ? 0x3f7fc0 : 0xd9b94e), 8);
    can.position.set(-1.9 + i * 0.15, SIDEWALK + 0.08, -0.68);
    can.rotation.z = i ? 1.35 : 0.1;
    litter.add(can);
  }
  // paper cup stack
  for (let i = 0; i < 3; i++) {
    const cup = cylinder(0.065, 0.05, 0.13, toon(0xf3eee2), 10);
    cup.position.set(-0.95, SIDEWALK + 0.065 + i * 0.07, -0.95);
    litter.add(cup);
    const sleeve = cylinder(0.067, 0.056, 0.035, toon(0x9b6b45), 10);
    sleeve.position.set(-0.95, SIDEWALK + 0.06 + i * 0.07, -0.95);
    litter.add(sleeve);
  }
  // carton lying on the ground + loose bottle
  const carton = box(0.22, 0.14, 0.1, toon(0xe9dfc8), -1.0, SIDEWALK + 0.08, -0.25);
  carton.rotation.z = 0.25;
  litter.add(carton);
  litter.add(box(0.22, 0.05, 0.1, toon(0x3f7a9a), -1.0, SIDEWALK + 0.1, -0.25).rotateZ(0.25));
  const looseBottle = cylinder(0.045, 0.055, 0.23, toon(0xb6dbe8, { transparent: true, opacity: 0.7 }), 8);
  looseBottle.position.set(-1.62, SIDEWALK + 0.05, -1.0);
  looseBottle.rotation.z = 1.4;
  litter.add(looseBottle);
  bins.add(litter);
  root.add(bins);
  rise(tl, bins, { delay: 5.55, duration: 0.7, from: -0.5, ease: Ease.outBack });

  /* =========================== umbrella stand ===================== */

  const umb = new THREE.Group();
  umb.position.set(-0.55, SIDEWALK, -0.52);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 5, 18), darkMetal);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.56;
  umb.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.014, 5, 18), darkMetal);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.1;
  umb.add(ring2);
  for (let i = 0; i < 4; i++) {
    const leg = cylinder(0.012, 0.012, 0.56, darkMetal, 5);
    leg.position.set(Math.cos((i / 4) * Math.PI * 2) * 0.25, 0.3, Math.sin((i / 4) * Math.PI * 2) * 0.25);
    umb.add(leg);
  }
  const umbrellaColors = [0x2f4f6f, 0xffa7b8, 0xe8c65a, 0];
  for (let i = 0; i < 4; i++) {
    const u = makeUmbrella(umbrellaColors[i], i === 3);
    const a = (i / 4) * Math.PI * 2 + 0.3;
    u.position.set(Math.cos(a) * 0.1, 0.0, Math.sin(a) * 0.1);
    u.rotation.z = Math.cos(a) * 0.28;
    u.rotation.x = Math.sin(a) * 0.28;
    u.scale.setScalar(0.92);
    umb.add(u);
  }
  // small sign
  const us = plane(0.42, 0.2, new THREE.MeshBasicMaterial({
    map: canvasTexture(256, 128, (c, w, h) => {
      c.fillStyle = '#f4ecd8';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#35564f';
      c.lineWidth = 6;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#35564f';
      c.textAlign = 'center';
      c.font = `700 56px ${JP_FONT}`;
      c.fillText('傘', w / 2, 80);
    }),
  }), 0, 0.74, 0.31);
  umb.add(us);
  root.add(umb);
  pop(tl, umb, { delay: 5.5, duration: 0.7, from: 0.05 });

  /* ============================== bins done ======================= */

  // A-frame welcome sign near the corner
  const aFrame = new THREE.Group();
  aFrame.name = 'aframe';
  aFrame.position.set(2.78, SIDEWALK, -0.12);
  aFrame.rotation.y = 0.35;
  const afMat = new THREE.MeshBasicMaterial({ map: posterTexture('oden') });
  const af1 = plane(0.62, 0.92, afMat, 0, 0.48, 0.12);
  af1.rotation.x = -0.16;
  aFrame.add(af1);
  const af2 = plane(0.62, 0.92, afMat, 0, 0.48, -0.12);
  af2.rotation.x = 0.16;
  af2.rotation.y = Math.PI;
  aFrame.add(af2);
  aFrame.add(box(0.66, 0.035, 0.035, toon(0x4a3a2c), 0, 0.94, 0));
  aFrame.add(box(0.66, 0.03, 0.26, toon(0x3a3228), 0, 0.02, 0));
  aFrame.add(box(0.66, 0.02, 0.02, toon(0x8d7857), 0, 0.23, 0.225));
  aFrame.add(box(0.66, 0.02, 0.02, toon(0x8d7857), 0, 0.23, -0.225));
  root.add(aFrame);
  pop(tl, aFrame, { delay: 5.65, duration: 0.6, from: 0.05 });

  /* ============================ street lamp ======================= */

  const lamp = new THREE.Group();
  lamp.name = 'streetlamp';
  lamp.position.set(5.25, SIDEWALK, 1.55);
  const lampPole = cylinder(0.075, 0.11, 5.1, toon(0x4b5a5d), 10);
  lampPole.position.y = 2.55;
  lampPole.castShadow = true;
  lamp.add(lampPole);
  lamp.add(cylinder(0.2, 0.24, 0.14, toon(0x3b444a), 12).translateY(0.07));
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.9, 0),
    new THREE.Vector3(0.3, 5.2, 0),
    new THREE.Vector3(0.9, 5.25, 0),
    new THREE.Vector3(1.25, 5.12, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.055, 6, false), toon(0x4b5a5d));
  lamp.add(arm);
  const lampHead = new THREE.Group();
  lampHead.position.set(1.3, 5.03, 0);
  lampHead.rotation.z = -0.1;
  const headBox = box(0.55, 0.14, 0.3, toon(0x3d474e), 0, 0, 0);
  lampHead.add(headBox);
  lampHead.add(box(0.45, 0.03, 0.22, basic(0xfff1c9), 0, -0.075, 0));
  const headGlow = glowSprite(0xffe1a4, 1.8, 0.55);
  headGlow.position.set(0, -0.05, 0);
  lampHead.add(headGlow);
  lamp.add(lampHead);

  addOutline(lampPole, 0.012);
  const lampHitA = makeHitBox(1.9, 1.15, 1.2, 1.3, 5.02, 0);
  lampHitA.name = 'hitLamp';
  const lampHitB = makeHitBox(0.5, 1.0, 0.5, 0, 0.8, 0);
  lampHitB.name = 'hitLampPole';
  lamp.add(lampHitA, lampHitB);
  let lampBurst = 0;
  const lampTap = () => { lampBurst = 2.5; };
  ctx.addInteraction(lampHitA, lampTap);
  ctx.addInteraction(lampHitB, lampTap);
  root.add(lamp);

  // light cone
  const coneUniforms = {
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color(0xffe3ae) },
  };
  const coneMat = new THREE.ShaderMaterial({
    uniforms: coneUniforms,
    vertexShader: /* glsl */ `
      varying float vY;
      void main() {
        vY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying float vY;
      void main() {
        float t = clamp(vY / 5.1 + 0.5, 0.0, 1.0);
        float a = uOpacity * pow(t, 1.8);
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5, 5.1, 26, 1, true), coneMat);
  cone.position.set(5.25 + 1.3, SIDEWALK + 5.03 - 2.55, 1.55);
  root.add(cone);

  const lampPool = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 4.5),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: 0xffdca0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lampPool.rotation.x = -Math.PI / 2;
  lampPool.position.set(5.25 + 1.3, 0.159, 1.55);
  root.add(lampPool);

  const spot = new THREE.SpotLight(0xffdfa6, 0, 17, 0.9, 0.72, 2);
  spot.position.set(5.25 + 1.3, SIDEWALK + 4.95, 1.55);
  spot.target.position.set(5.25 + 2.4, 0, 1.9);
  scene.add(spot);
  scene.add(spot.target);
  pointLights.push(spot);

  rise(tl, lamp, { delay: 5.0, duration: 1.0, from: -2.2, ease: Ease.outCubic });
  pop(tl, cone, { delay: 5.85, duration: 0.8, from: 0.02 });
  pop(tl, lampPool, { delay: 5.85, duration: 0.8, from: 0.02 });

  /* ========================== utility poles ======================= */

  const poles = new THREE.Group();
  poles.name = 'poles';
  root.add(poles);
  const wireMeshes = [];

  function makePole(x, z, h, detailed = false) {
    const g = new THREE.Group();
    g.position.set(x, SIDEWALK, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.17, h, 10),
      toon(0x8b9098)
    );
    pole.position.y = h / 2;
    pole.castShadow = true;
    g.add(pole);
    // rings
    for (let i = 0; i < 4; i++) {
      g.add(box(0.3, 0.03, 0.3, toon(0x6c737c), 0, h - 0.5 - i * 0.9, 0));
    }
    // crossarms
    for (const [hy, len, rot] of [[h - 0.45, 1.3, 0], [h - 0.95, 1.0, Math.PI / 2]]) {
      const arm = box(len, 0.09, 0.09, toon(0x4a5159), 0, hy, 0);
      arm.rotation.y = rot;
      g.add(arm);
      const dir = rot === 0 ? [1, 0] : [0, 1];
      for (const s of [-1, 1]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 6), toon(0xe4e4d8));
        ins.position.set(dir[0] * len * 0.42 * s, hy + 0.12, dir[1] * len * 0.42 * s);
        g.add(ins);
      }
    }
    // transformer
    if (!detailed) {
      const tr = cylinder(0.28, 0.28, 0.8, toon(0x5e646c), 10);
      tr.position.set(0.32, h - 1.7, 0);
      g.add(tr);
    } else {
      const tr = cylinder(0.24, 0.24, 0.7, toon(0x5e646c), 10);
      tr.position.set(0.33, h - 1.55, 0.05);
      g.add(tr);
      g.add(box(0.24, 0.34, 0.18, toon(0x6a7179), -0.25, 3.1, 0.1));
      g.add(box(0.14, 0.2, 0.1, toon(0xc9c9be), 0.25, 3.5, 0.1));
    }
    // step bolts
    for (let i = 0; i < 8; i++) {
      const a = i * 1.4;
      g.add(box(0.16, 0.02, 0.02, toon(0x646b74), Math.cos(a) * 0.12, 1.0 + i * 0.7, Math.sin(a) * 0.12));
    }
    return { g, h };
  }

  const mainPole = makePole(5.85, 4.25, 7.5, true);
  poles.add(mainPole.g);
  const secondaryPole = makePole(5.85, -9.9, 7.2, false);
  poles.add(secondaryPole.g);

  // signs on main pole
  const signPlate = plane(1.02, 0.44, new THREE.MeshBasicMaterial({ map: streetSignTexture() }), 5.85, SIDEWALK + 3.3, 4.44);
  poles.add(signPlate);
  const signBar = box(1.06, 0.5, 0.04, darkMetal, 5.85, SIDEWALK + 3.3, 4.39);
  poles.add(signBar);

  // pedestrian signal
  const pedSig = new THREE.Group();
  pedSig.position.set(5.85, SIDEWALK + 2.55, 4.45);
  pedSig.add(box(0.34, 0.5, 0.2, darkMetal, 0, 0, 0));
  const pedFace = plane(0.28, 0.44, new THREE.MeshBasicMaterial({ map: pedestrianTexture() }), 0, 0, 0.105);
  pedSig.add(pedFace);
  const pedGlow = glowSprite(0xff5c4d, 0.9, 0.3);
  pedGlow.position.set(0, 0.08, 0.16);
  pedSig.add(pedGlow);
  poles.add(pedSig);

  // convex mirror
  const mirror = new THREE.Group();
  mirror.position.set(5.85, SIDEWALK + 4.35, 4.5);
  mirror.rotation.y = 0.7;
  mirror.add(box(0.1, 0.1, 0.18, darkMetal, 0, 0, -0.1));
  const mrim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.026, 6, 24), toon(0xf17b45));
  mrim.position.z = 0.12;
  mirror.add(mrim);
  const mface = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ map: mirrorTexture() }));
  mface.position.z = 0.125;
  mirror.add(mface);
  const mback = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), toon(0x3b4148));
  mback.position.z = 0.1;
  mback.rotation.y = Math.PI;
  mirror.add(mback);
  poles.add(mirror);

  // cables from the main pole
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x20252e });
  function wire(points, radius = 0.018, delay = 5.6) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 40, radius, 4, false);
    const mesh = new THREE.Mesh(geo, wireMat);
    const total = geo.index.count;
    geo.setDrawRange(0, 0);
    root.add(mesh);
    wireMeshes.push({ geo, total, delay });
    return mesh;
  }
  const top = SIDEWALK + 7.5;
  // spans between the two poles
  for (let i = 0; i < 3; i++) {
    wire([
      [5.85, top - 0.1 - i * 0.16, 4.25],
      [5.85, top - 0.55 - i * 0.2, -2.0],
      [5.85, top - 0.1 - i * 0.16, -9.9],
    ], 0.017, 5.45 + i * 0.08);
  }
  // across to the neighbour roof
  for (let i = 0; i < 2; i++) {
    wire([
      [5.85, top - 0.35 - i * 0.22, 4.25],
      [-1.5, top - 1.2 - i * 0.3, 2.2],
      [-10.15, 6.45 - i * 0.2, 1.6],
    ], 0.016, 5.7 + i * 0.1);
  }
  // service drop to the store roof
  wire([
    [5.85, top - 0.5, 4.25],
    [3.0, 5.25, 1.2],
    [1.7, 4.72, -2.3],
  ], 0.014, 5.8);
  // secondary pole to the rear building
  wire([
    [5.85, top - 0.25, -9.9],
    [5.0, 7.4, -10.2],
    [4.1, 7.85, -10.7],
  ], 0.014, 5.95);
  // a loose cable loop
  wire([
    [5.9, 4.4, 4.3],
    [6.15, 3.9, 4.5],
    [6.0, 3.4, 4.7],
    [5.85, 3.7, 4.4],
  ], 0.012, 6.0);

  rise(tl, poles, { delay: 4.9, duration: 1.1, from: -2.4, ease: Ease.outCubic });
  wireMeshes.forEach((w) => {
    tl.add({
      delay: w.delay,
      duration: 0.9,
      ease: Ease.outCubic,
      onStart() { w.geo.setDrawRange(0, 0); },
      onUpdate(t) { w.geo.setDrawRange(0, Math.floor((w.total * t) / 3) * 3); },
      onComplete() { w.geo.setDrawRange(0, w.total); },
    });
  });

  /* ============================ guardrails ======================== */

  function guardrail(points, horizontalAxis, delay) {
    const g = new THREE.Group();
    const postMat = toon(0x3e6b5a);
    const railMat = toon(0xe2e6e5);
    // posts + two rails
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      const post = cylinder(0.035, 0.045, 0.86, postMat, 6);
      post.position.set(x, 0.43, z);
      g.add(post);
      const base = cylinder(0.08, 0.09, 0.06, toon(0x777f83), 6);
      base.position.set(x, 0.03, z);
      g.add(base);
      if (i > 0) {
        const [px, pz] = points[i - 1];
        for (const y of [0.48, 0.78]) {
          g.add(tubeBetween([px, y, pz], [x, y, z], 0.028, railMat, 4, 6));
        }
      }
    }
    // rounded caps
    for (const [x, z] of [points[0], points[points.length - 1]]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), railMat);
      cap.position.set(x, 0.78, z);
      g.add(cap);
    }
    // reflectors
    for (let i = 1; i < points.length - 1; i++) {
      const [x, z] = points[i];
      const ref = box(0.05, 0.1, 0.02, basic(0xffb15c), x, 0.63, z + 0.05);
      g.add(ref);
    }
    root.add(g);
    rise(tl, g, { delay, duration: 0.7, from: -0.6 });
    return g;
  }
  guardrail([
    [-9.8, 4.38], [-8.2, 4.38], [-6.6, 4.38], [-5.0, 4.38], [-3.4, 4.38],
  ], 'x', 5.35);
  guardrail([
    [6.08, -9.2], [6.08, -7.6], [6.08, -6.0], [6.08, -4.4],
  ], 'z', 5.45);

  /* ============================ bulletin ========================== */

  const bulletin = new THREE.Group();
  bulletin.position.set(-8.82, SIDEWALK, 1.45);
  bulletin.rotation.y = 0.1;
  const bPostMat = toon(0x5a4432);
  bulletin.add(box(0.07, 2.05, 0.07, bPostMat, -0.9, 1.02, 0.1));
  bulletin.add(box(0.07, 2.05, 0.07, bPostMat, 0.9, 1.02, 0.1));
  bulletin.add(box(1.95, 1.2, 0.06, bPostMat, 0, 1.55, 0.13));
  const bFace = plane(1.78, 1.05, new THREE.MeshBasicMaterial({ map: bulletinTexture() }), 0, 1.56, 0.175);
  bulletin.add(bFace);
  // little roof
  bulletin.add(box(2.2, 0.06, 0.4, toon(0x3b3f45), 0, 2.24, 0.18));
  bulletin.add(box(2.1, 0.035, 0.06, toon(0x6c7781), 0, 2.18, 0.35));
  root.add(bulletin);
  rise(tl, bulletin, { delay: 5.5, duration: 0.8, from: -1.2, ease: Ease.outBack });

  /* ========================== parking sign ======================== */

  const ps = new THREE.Group();
  ps.position.set(6.15, SIDEWALK, -3.0);
  ps.add(cylinder(0.035, 0.035, 2.2, metal, 6).translateY(1.1));
  const psFace = plane(0.5, 0.62, new THREE.MeshBasicMaterial({ map: parkSignTexture() }), 0, 1.95, 0);
  psFace.rotation.y = Math.PI / 2;
  ps.add(psFace);
  ps.add(box(0.04, 0.7, 0.58, darkMetal, -0.035, 1.95, 0).translateX(0));
  ps.rotation.y = 0.0;
  root.add(ps);
  pop(tl, ps, { delay: 5.5, duration: 0.6, from: 0.05 });

  /* ============================ light power ======================= */

  let pylonPower = 0;
  let vendPower = 0;
  let lampPower = 0;
  tl.add({
    delay: 5.5,
    duration: 0.9,
    onUpdate(t) { pylonPower = t; },
  });
  tl.add({
    delay: 5.45,
    duration: 0.9,
    onUpdate(t) {
      vendPower = t;
      vendLight.intensity = 8.0 * t;
      vendGlowPlane.material.opacity = 0.26 * t;
    },
  });
  tl.add({
    delay: 5.85,
    duration: 0.9,
    onUpdate(t) {
      lampPower = t;
      spot.intensity = 72 * t;
      coneUniforms.uOpacity.value = 0.13 * t;
      lampPool.material.opacity = 0.20 * t;
      headGlow.material.opacity = 0.55 * t;
    },
  });

  const flickPylon = makeFlicker(31);
  const flickVend = makeFlicker(17);
  const flickLamp = makeFlicker(5);
  ctx.updaters.push((time, dt) => {
    if (pylonBurst > 0) pylonBurst = Math.max(0, pylonBurst - dt);
    if (vendBurst > 0) vendBurst = Math.max(0, vendBurst - dt);
    if (lampBurst > 0) lampBurst = Math.max(0, lampBurst - dt);
    const pylonF = pylonBurst > 0
      ? (Math.sin(time * 47) * Math.sin(time * 23 + 1.1) > 0 ? 1 : 0.2) : 1;
    const vendF = vendBurst > 0
      ? 0.72 + 0.28 * Math.sin(time * 34) : 1;
    const lampF = lampBurst > 0
      ? (Math.sin(time * 49) * Math.sin(time * 19 + 0.7) > 0 ? 1 : 0.16) : 1;
    if (pylonPower > 0) {
      const f = flickPylon(time, 1);
      const k = 1.15 * (0.3 + 0.7 * Math.max(0.25, pylonPower * f)) * pylonF;
      faceMat.color.setScalar(k);
      pyGlow1.material.opacity = 0.16 * pylonPower * f * pylonF;
      pyGlow2.material.opacity = 0.16 * pylonPower * f * pylonF;
      pylonLight.intensity = 7.5 * pylonPower * f * pylonF;
    }
    if (vendPower > 0) {
      const k = 1.12 * (0.55 + 0.45 * flickVend(time, 1)) * vendF;
      vendMats.forEach((m) => m.color.setScalar(k));
      vendGlowPlane.material.opacity = 0.26 * vendPower * (0.8 + 0.2 * k);
      vendLight.intensity = 8.0 * vendPower * vendF;
    }
    if (lampPower > 0) {
      const f = lampPower * flickLamp(time, 1) * lampF;
      spot.intensity = 72 * f;
      coneUniforms.uOpacity.value = 0.13 * f;
      lampPool.material.opacity = 0.20 * f;
      headGlow.material.opacity = 0.55 * f;
    }
    for (const st of vendStates) {
      for (const item of st.cans) {
        if (!item.falling) continue;
        item.t += dt;
        const p = Math.min(1, item.t / 0.66);
        const e = 1 - Math.pow(1 - p, 3);
        const tgt = item.target;
        item.mesh.position.x = 0.52 + (tgt.x - 0.52) * e;
        item.mesh.position.z = 0.12 + (tgt.z - 0.12) * e;
        item.mesh.position.y = 0.82 + (tgt.y - 0.82) * e + Math.sin(p * Math.PI) * 0.025;
        item.mesh.rotation.y = tgt.ry * e;
        item.mesh.rotation.z = tgt.rz * e;
        if (p >= 1) {
          item.falling = false;
          item.mesh.position.set(tgt.x, tgt.y, tgt.z);
          item.mesh.rotation.set(0, tgt.ry, tgt.rz);
        }
      }
      if (st.rabbitFalling) {
        st.rabbitT += dt;
        const p = Math.min(1, st.rabbitT / 0.95);
        const e = 1 - Math.pow(1 - p, 3);
        st.rabbit.position.x = 0.52 + (0.96 - 0.52) * e;
        st.rabbit.position.z = 0.1 + (-0.02 - 0.1) * e;
        st.rabbit.position.y = 0.96 + (0.0 - 0.96) * e + Math.sin(p * Math.PI) * 0.04;
        st.rabbit.rotation.y = (-Math.PI / 2 + 0.35) * (1 - e) + (-Math.PI / 2) * e;
        st.rabbit.rotation.z = 0.22 * (1 - e);
        if (p >= 1) {
          st.rabbitFalling = false;
          st.rabbit.position.set(0.96, 0.0, -0.02);
          st.rabbit.rotation.set(0, -Math.PI / 2, 0);
          if (st.rabbitEntry) st.rabbitEntry.enabled = true;
        }
      }
    }
  });

  // small roof mast for the service drop
  const mast = box(0.06, 1.1, 0.06, darkMetal, 1.7, 4.1, -2.3);
  root.add(mast);
  root.add(box(0.14, 0.04, 0.14, toon(0x59616b), 1.7, 4.66, -2.3));

  return { root, pointLights, wireMeshes };
}
