import * as THREE from 'three';
import {
  addOutline,
  addOutlineDeep,
  basic,
  box,
  canvasTexture,
  cylinder,
  extrudeFlat,
  glowSprite,
  group,
  makeHitBox,
  JP_FONT,
  makeCanvas,
  plane,
  roundRect,
  shadowMesh,
  toon,
  tubeBetween,
} from './helpers.js';
import {
  facadeTexture,
  neonSignTexture,
  plasterTexture,
  shutterTexture,
  tileWallTexture,
} from './textures.js';
import { Ease, makeFlicker, pop, rise } from './anim.js';
import { LAYOUT } from './world.js';

/* ------------------------------------------------------------------ */

function norenTexture() {
  return canvasTexture(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#20384f';
    ctx.fillRect(0, 0, w, h);
    // fabric weave
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.012 + (i % 3) * 0.006})`;
      ctx.fillRect((i * 71) % w, (i * 37) % h, 2, h);
    }
    // three panels
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 320;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 5, 0, 4, h);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 2, 0, 4, h);
    }
    // circle + star
    ctx.strokeStyle = 'rgba(247,241,225,0.92)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w / 2, 132, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(247,241,225,0.92)';
    drawStar(ctx, w / 2, 132, 56, 17);
    ctx.fill();
    ctx.font = `700 88px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('星', w / 2, 286);
    // bottom hem
    ctx.fillStyle = 'rgba(247,241,225,0.2)';
    ctx.fillRect(0, h - 16, w, 5);
  });
}

function lanternTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#a6241f');
    g.addColorStop(0.25, '#f4e6cf');
    g.addColorStop(0.55, '#fff4dc');
    g.addColorStop(0.8, '#f0dfc2');
    g.addColorStop(1, '#a6241f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(150,35,28,0.9)';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillRect(0, h - 22, w, 22);
    ctx.strokeStyle = 'rgba(150,35,28,0.35)';
    ctx.lineWidth = 2;
    for (let y = 30; y < h - 30; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#a6241f';
    ctx.font = `800 120px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('酒', 64, 156);
    ctx.fillText('酒', 192, 156);
    // glow
    const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    glow.addColorStop(0, 'rgba(255,232,180,0.5)');
    glow.addColorStop(1, 'rgba(255,232,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
}

function awningTexture() {
  return canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e9dfc9';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = '#315f57';
        ctx.fillRect((i / 8) * w, 0, w / 8, h);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(0, 0, w, 5);
  });
}

function addressPlateTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#20537a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#20537a';
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${JP_FONT}`;
    ctx.fillText('星町 1-12', w / 2, 70);
    ctx.font = `500 20px ${JP_FONT}`;
    ctx.fillText('HOSHIMACHI', w / 2, 102);
  });
}

function miniSignTexture(text, sub = '') {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f3ead6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2f4f52';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#223a3e';
    ctx.textAlign = 'center';
    ctx.font = `800 92px ${JP_FONT}`;
    ctx.fillText(text, w / 2, 138);
    if (sub) {
      ctx.font = `600 30px ${JP_FONT}`;
      ctx.fillStyle = 'rgba(34,58,62,0.7)';
      ctx.fillText(sub, w / 2, 192);
    }
  });
}

function drawStar(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/* ------------------------------------------------------------------ */

export function buildEnvironment(scene, tl, ctx) {
  const root = new THREE.Group();
  root.name = 'environment';
  scene.add(root);

  const plasterMat = toon(0x8f8575, { map: plasterTexture() });
  const tileMat = toon(0x756d61, { map: tileWallTexture() });
  const darkTrim = toon(0x2f3640);
  const warmWood = toon(0x5b4030);
  const concrete = toon(0x69707d);
  const metal = toon(0x77808a);

  /* ============================ neighbor ========================== */

  const neighbor = new THREE.Group();
  neighbor.name = 'neighbor';
  root.add(neighbor);

  const nX0 = -12;
  const nX1 = -10.0;
  const nZ0 = -12;
  const nZ1 = 2.0;
  const nTop = 6.3;

  const lower = box(nX1 - nX0, 2.55, nZ1 - nZ0, tileMat, (nX0 + nX1) / 2, 1.425, (nZ0 + nZ1) / 2);
  lower.castShadow = true;
  lower.receiveShadow = true;
  neighbor.add(lower);
  const upper = box(nX1 - nX0, nTop - 2.7, nZ1 - nZ0, plasterMat, (nX0 + nX1) / 2, (nTop + 2.7) / 2, (nZ0 + nZ1) / 2);
  upper.castShadow = true;
  upper.receiveShadow = true;
  neighbor.add(upper);

  // floor division trim, roof + parapet
  neighbor.add(box(2.12, 0.1, nZ1 - nZ0 + 0.12, darkTrim, -11.0, 2.7, (nZ0 + nZ1) / 2));
  const nRoof = box(2.3, 0.16, nZ1 - nZ0 + 0.3, toon(0x4a4d55), -11.0, nTop + 0.1, (nZ0 + nZ1) / 2 - 0.02);
  nRoof.castShadow = true;
  neighbor.add(nRoof);
  neighbor.add(box(2.16, 0.24, 0.12, toon(0x3d424b), -11.0, nTop + 0.28, nZ1 + 0.08));
  neighbor.add(box(2.16, 0.24, 0.12, toon(0x3d424b), -11.0, nTop + 0.28, nZ0 - 0.08));
  neighbor.add(box(0.12, 0.24, nZ1 - nZ0, toon(0x3d424b), nX0 - 0.08, nTop + 0.28, (nZ0 + nZ1) / 2));
  neighbor.add(box(0.12, 0.24, nZ1 - nZ0, toon(0x3d424b), nX1 + 0.08, nTop + 0.28, (nZ0 + nZ1) / 2));
  [lower, upper, nRoof].forEach((m) => addOutline(m, 0.018));

  // entrance on the street face (z = nZ1)
  const doorX = -11.35;
  neighbor.add(box(1.08, 2.12, 0.12, darkTrim, doorX, 1.28, nZ1 + 0.02));
  const doorGlass = plane(0.86, 1.88, basic(0x3a2b24), doorX, 1.25, nZ1 + 0.09);
  doorGlass.material = new THREE.MeshBasicMaterial({
    map: canvasTexture(256, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#e6b978');
      g.addColorStop(0.45, '#a86638');
      g.addColorStop(1, '#4a291d');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,232,184,0.34)';
      c.fillRect(30, 60, w - 60, 130);
      c.fillStyle = 'rgba(40,22,18,0.55)';
      for (let i = 0; i < 4; i++) c.fillRect(30, 80 + i * 72, w - 60, 8);
    }),
  });
  doorGlass.material.transparent = false;
  neighbor.add(doorGlass);
  // warm glow from the doorway
  const doorwayGlow = glowSprite(0xffb870, 2.1, 0.34);
  doorwayGlow.position.set(doorX, 1.6, nZ1 + 0.2);
  neighbor.add(doorwayGlow);

  // noren above the door
  const noren = plane(1.55, 0.48, new THREE.MeshBasicMaterial({
    map: norenTexture(), transparent: true, depthWrite: false,
  }), doorX, 2.32, nZ1 + 0.16);
  noren.renderOrder = 3;
  neighbor.add(noren);
  neighbor.add(tubeBetween([doorX - 0.85, 2.58, nZ1 + 0.16], [doorX + 0.85, 2.58, nZ1 + 0.16], 0.018, darkTrim));

  // awning
  const awning = box(2.3, 0.04, 1.0, toon(0xffffff, { map: awningTexture() }), -11.0, 2.68, nZ1 + 0.52);
  awning.rotation.x = 0.2;
  awning.castShadow = true;
  neighbor.add(awning);
  neighbor.add(tubeBetween([-12.05, 2.66, nZ1 + 0.98], [-12.05, 2.95, nZ1 + 0.1], 0.012, metal));
  neighbor.add(tubeBetween([-9.95, 2.66, nZ1 + 0.98], [-9.95, 2.95, nZ1 + 0.1], 0.012, metal));

  // red lantern under the awning
  const lantern = new THREE.Group();
  lantern.position.set(-11.88, 2.16, nZ1 + 0.72);
  const lanBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.4, 12, 1, true),
    new THREE.MeshBasicMaterial({ map: lanternTexture(), side: THREE.DoubleSide })
  );
  lanBody.rotation.y = Math.PI / 2;
  lantern.add(lanBody);
  const capMat = toon(0x25241f);
  const capT = cylinder(0.13, 0.15, 0.05, capMat, 10);
  capT.position.y = 0.22;
  const capB = cylinder(0.15, 0.13, 0.05, capMat, 10);
  capB.position.y = -0.22;
  lantern.add(capT, capB);
  lantern.add(tubeBetween([0, 0.25, 0], [0, 0.55, 0], 0.01, capMat));
  neighbor.add(lantern);
  const lanternGlow = glowSprite(0xffa45c, 1.5, 0.34);
  lanternGlow.position.set(-11.88, 2.16, nZ1 + 0.75);
  neighbor.add(lanternGlow);

  // small window left of entrance
  const win1 = new THREE.Group();
  win1.position.set(-11.93, 1.55, nZ1 + 0.05);
  win1.add(box(0.55, 0.9, 0.08, darkTrim, 0, 0, 0));
  const win1Pane = plane(0.44, 0.78, basic(0xffd396), 0, 0, 0.05);
  win1.add(win1Pane);
  for (let i = 0; i < 3; i++) win1.add(box(0.02, 0.78, 0.02, darkTrim, -0.14 + i * 0.14, 0, 0.06));
  neighbor.add(win1);

  // upper windows
  function addWindow(x, y, w, h, warm = true) {
    const g = new THREE.Group();
    g.position.set(x, y, nZ1 + 0.06);
    g.add(box(w + 0.12, h + 0.12, 0.1, darkTrim, 0, 0, 0));
    const paneMat = basic(warm ? 0xffd59b : 0xaed6f3);
    g.add(plane(w, h, paneMat, 0, 0, 0.065));
    // curtain hint
    g.add(plane(w * 0.25, h, new THREE.MeshBasicMaterial({
      color: warm ? 0xffe7c1 : 0xd8ebfb,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }), -w * 0.35, 0, 0.07));
    g.add(box(w + 0.2, 0.06, 0.18, toon(0xb8b3a7), 0, -h / 2 - 0.07, 0.03));
    neighbor.add(g);
    return g;
  }
  addWindow(-11.05, 3.95, 0.9, 0.75, true);
  addWindow(-11.75, 5.25, 0.82, 0.7, false);
  addWindow(-10.45, 5.1, 0.66, 0.66, true);

  // balcony rail
  const balcony = new THREE.Group();
  balcony.position.set(-11.3, 3.05, nZ1 + 0.35);
  balcony.add(box(1.7, 0.06, 0.62, toon(0x6c6b66), 0, 0, 0));
  balcony.add(box(1.7, 0.04, 0.04, toon(0x424a50), 0, 0.45, 0.29));
  for (let i = 0; i < 6; i++) balcony.add(box(0.025, 0.45, 0.025, toon(0x424a50), -0.75 + i * 0.3, 0.23, 0.29));
  // pot plants
  for (let i = 0; i < 2; i++) {
    const pot = cylinder(0.1, 0.08, 0.16, toon(0x9c6a4a), 8);
    pot.position.set(-0.5 + i * 0.5, 0.12, 0.15);
    balcony.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), toon(0x3c634c));
    bush.position.set(-0.5 + i * 0.5, 0.3, 0.15);
    balcony.add(bush);
  }
  neighbor.add(balcony);

  // wall AC under window
  const acN = new THREE.Group();
  acN.position.set(-11.0, 0.7, nZ1 + 0.25);
  acN.add(box(0.72, 0.42, 0.32, toon(0xd4d4ce), 0, 0, 0));
  const fanN = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 5, 16), toon(0x6f767d));
  fanN.position.set(0.0, 0, 0.17);
  acN.add(fanN);
  for (let i = 0; i < 3; i++) {
    const b = box(0.03, 0.2, 0.01, toon(0x8d949a), 0, 0, 0.17);
    b.rotation.z = i * 0.9;
    acN.add(b);
  }
  acN.add(tubeBetween([0.2, -0.2, 0.05], [0.25, 0.3, 0.05], 0.02, metal));
  neighbor.add(acN);

  // wall-mounted vertical neon sign, facing +X
  const neon = new THREE.Group();
  neon.position.set(-9.86, 4.35, 1.15);
  neon.add(box(0.16, 1.8, 0.56, toon(0x1a1e27), 0, 0, 0));
  const neonFace = plane(0.5, 1.72, new THREE.MeshBasicMaterial({
    map: neonSignTexture('スナック星', { color: '#ff7fb8' }),
    transparent: false,
  }), 0.086, 0, 0);
  neonFace.rotation.y = Math.PI / 2;
  neon.add(neonFace);
  const neonFace2 = neonFace.clone();
  neonFace2.rotation.y = -Math.PI / 2;
  neonFace2.position.x = -0.086;
  neon.add(neonFace2);
  // mounting arms
  neon.add(tubeBetween([-0.25, 0.4, 0], [-0.08, 0.4, 0], 0.018, metal));
  neon.add(tubeBetween([-0.25, -0.4, 0], [-0.08, -0.4, 0], 0.018, metal));
  const neonGlow = glowSprite(0xff7fb8, 2.0, 0.30);
  neonGlow.position.set(0.18, 0, 0);
  neon.add(neonGlow);
  neighbor.add(neon);

  // neighbor shutter on the alley face, near the street
  const shutter = plane(1.15, 1.7, new THREE.MeshBasicMaterial({ map: shutterTexture() }), nX1 - 0.02, 1.0, 0.95);
  shutter.rotation.y = Math.PI / 2;
  neighbor.add(shutter);
  neighbor.add(box(0.06, 1.8, 1.25, darkTrim, nX1 - 0.04, 1.02, 0.95));

  // front-facing neon sign above the entrance
  const neonFront = new THREE.Group();
  neonFront.position.set(-10.55, 4.18, nZ1 + 0.12);
  neonFront.add(box(0.62, 1.62, 0.14, toon(0x1a1e27), 0, 0, 0));
  const nf = plane(0.54, 1.5, new THREE.MeshBasicMaterial({ map: neonSignTexture('スナック星', { color: '#ff8fc0' }) }), 0, 0, 0.075);
  nf.material.color.setScalar(0.16);
  neonFront.add(nf);
  const nfGlow = glowSprite(0xff8fc0, 2.6, 0);
  nfGlow.position.set(0, 0, 0.3);
  neonFront.add(nfGlow);
  neonFront.add(box(0.07, 0.07, 0.3, toon(0x313743), 0, 0.55, -0.18));
  neonFront.add(box(0.07, 0.07, 0.3, toon(0x313743), 0, -0.55, -0.18));
  neighbor.add(neonFront);
  const neonHit = makeHitBox(0.9, 1.8, 0.7, 0, 0, 0.32);
  neonHit.name = 'hitNeon';
  neonFront.add(neonHit);
  let neonBurst = 0;
  ctx.addInteraction(neonHit, () => { neonBurst = 2.4; });
  // warm izakaya board
  const izaBoard = plane(1.1, 0.3, new THREE.MeshBasicMaterial({ map: miniSignTexture('酒処 星', 'SAKE & SNACKS') }), -11.15, 2.96, nZ1 + 0.1);
  neighbor.add(izaBoard);

  // address plate
  const plate = plane(0.38, 0.2, new THREE.MeshBasicMaterial({ map: addressPlateTexture() }), -10.35, 2.4, nZ1 + 0.08);
  neighbor.add(plate);

  // pipes on the alley face
  const np1 = cylinder(0.04, 0.04, 5.8, toon(0x7c848b), 8);
  np1.position.set(nX1 - 0.09, 3.05, -3.0);
  neighbor.add(np1);
  const np2 = cylinder(0.03, 0.03, 4.2, toon(0x6e757c), 8);
  np2.position.set(nX1 - 0.13, 2.6, -1.2);
  neighbor.add(np2);
  for (let i = 0; i < 3; i++) {
    neighbor.add(box(0.05, 0.04, 0.3, toon(0x565d64), nX1 - 0.1, 1.2 + i * 1.3, -3.0));
  }

  // alley window (warm)
  const alleyWin = plane(0.7, 0.85, basic(0xffd9a1), nX1 - 0.16, 4.4, -6.4);
  alleyWin.rotation.y = Math.PI / 2;
  neighbor.add(alleyWin);
  neighbor.add(box(0.06, 1.0, 0.86, darkTrim, nX1 - 0.12, 4.4, -6.4));

  // rooftop water tank (silhouette)
  const nTank = new THREE.Group();
  nTank.position.set(-10.8, 6.45, -7.5);
  const tank = cylinder(0.45, 0.5, 0.9, toon(0x6b727a), 12);
  tank.position.y = 0.8;
  nTank.add(tank);
  for (let i = 0; i < 4; i++) {
    nTank.add(box(0.06, 0.7, 0.06, toon(0x4a5159), (i % 2 ? 0.32 : -0.32), 0.35, i < 2 ? 0.32 : -0.32));
  }
  nTank.add(cylinder(0.52, 0.52, 0.07, toon(0x565e66), 12).translateY(1.28));
  neighbor.add(nTank);
  const antenna = cylinder(0.014, 0.014, 1.8, toon(0x41484f), 5);
  antenna.position.set(-11.7, 7.3, -2.3);
  neighbor.add(antenna);
  neighbor.add(box(0.7, 0.025, 0.02, toon(0x41484f), -11.7, 7.8, -2.3));

  // wall lamp by the alley corner
  const alleyLamp = new THREE.Group();
  alleyLamp.position.set(-9.92, 2.3, 0.1);
  alleyLamp.add(box(0.1, 0.08, 0.2, toon(0x3b4148), 0, 0, 0));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), basic(0xffdf9c));
  bulb.position.set(0.04, -0.08, 0);
  alleyLamp.add(bulb);
  const lampGlow = glowSprite(0xffc77a, 0.8, 0.3);
  lampGlow.position.set(0.08, -0.06, 0);
  alleyLamp.add(lampGlow);
  neighbor.add(alleyLamp);

  /* ============================ rear building ===================== */

  const rear = new THREE.Group();
  rear.name = 'rear-building';
  root.add(rear);

  const rX0 = -8.0;
  const rX1 = 6.0;
  const rZ0 = -12;
  const rZ1 = -10.6;
  const rTop = 7.8;
  const rearBody = box(rX1 - rX0, rTop - 0.15, rZ1 - rZ0, toon(0x3b414e), (rX0 + rX1) / 2, (rTop + 0.15) / 2, (rZ0 + rZ1) / 2);
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  rear.add(rearBody);

  // facade art plane
  const rearFacadeTex = facadeTexture({ base: '#2c3240', cols: 7, rows: 5, lit: 0.3, warm: true });
  const rearFacade = plane(13.7, 7.5, new THREE.MeshBasicMaterial({ map: rearFacadeTex }), -1.0, 3.9, rZ1 + 0.012);
  rear.add(rearFacade);
  // ledges / depth bands
  for (let f = 0; f < 3; f++) {
    rear.add(box(14.0, 0.1, 0.3, toon(0x333947), -1.0, 2.0 + f * 2.2, rZ1 + 0.13));
  }
  // parapet and roof equipment
  rear.add(box(14.2, 0.18, 0.16, toon(0x2c313d), -1.0, rTop + 0.15, rZ1 + 0.02));
  const rTank = cylinder(0.62, 0.68, 1.05, toon(0x555d67), 12);
  rTank.position.set(2.2, rTop + 0.95, -11.35);
  rear.add(rTank);
  for (let i = 0; i < 4; i++) {
    rear.add(box(0.08, 0.62, 0.08, toon(0x4b535d), 2.2 + (i % 2 ? 0.42 : -0.42), rTop + 0.34, -11.35 + (i < 2 ? 0.36 : -0.36)));
  }
  for (let i = 0; i < 3; i++) {
    const acR = box(1.0, 0.5, 0.6, toon(0x545c66), -4.5 + i * 3.2, rTop + 0.4, -11.2);
    rear.add(acR);
  }
  const rAnt = cylinder(0.02, 0.02, 2.6, toon(0x333a43), 5);
  rAnt.position.set(-6.6, rTop + 1.5, -11.4);
  rear.add(rAnt);
  // neon sign
  const rearNeon = new THREE.Group();
  rearNeon.position.set(4.7, 5.85, rZ1 + 0.2);
  rearNeon.add(box(0.6, 2.2, 0.12, toon(0x1a1e27), 0, 0, 0));
  const rn = plane(0.52, 2.06, new THREE.MeshBasicMaterial({
    map: neonSignTexture('カラオケ', { color: '#ffd06e' }),
  }), 0, 0, 0.07);
  rearNeon.add(rn);
  const rnGlow = glowSprite(0xffd06e, 2.4, 0.26);
  rnGlow.position.set(0, 0, 0.2);
  rearNeon.add(rnGlow);
  rearNeon.add(box(0.06, 0.06, 0.3, toon(0x313743), 0, 0.6, -0.15));
  rearNeon.add(box(0.06, 0.06, 0.3, toon(0x313743), 0, -0.6, -0.15));
  rear.add(rearNeon);
  addOutline(rearBody, 0.018);
  // back alley face of the rear building
  const rearBackTex = facadeTexture({ base: '#262b36', cols: 6, rows: 4, lit: 0.26, warm: false });
  const rearBack = plane(13.6, 7.45, new THREE.MeshBasicMaterial({ map: rearBackTex }), -1.0, 3.9, -12.012);
  rearBack.rotation.y = Math.PI;
  rear.add(rearBack);
  const backNeon = plane(0.44, 1.9, new THREE.MeshBasicMaterial({
    map: neonSignTexture('BAR 星', { color: '#66e6ff' }),
  }), 2.5, 5.3, -12.03);
  backNeon.rotation.y = Math.PI;
  rear.add(backNeon);
  const backNeonGlow = glowSprite(0x66e6ff, 1.7, 0.24);
  backNeonGlow.position.set(2.5, 5.3, -12.2);
  rear.add(backNeonGlow);
  for (let i = 0; i < 7; i++) {
    rear.add(box(0.05, 0.9, 0.05, toon(0x4b525c), -7.2 + i * 2.1, rTop + 0.5, -11.96));
  }
  rear.add(box(13.0, 0.05, 0.05, toon(0x4b525c), -0.8, rTop + 0.88, -11.96));
  rear.add(box(13.0, 0.04, 0.04, toon(0x4b525c), -0.8, rTop + 0.5, -11.96));
  // neighbour back window / pipe
  const nBackWin = plane(0.7, 0.8, basic(0x93c7de), -11.2, 4.8, -12.01);
  nBackWin.rotation.y = Math.PI;
  neighbor.add(nBackWin);
  neighbor.add(box(0.8, 0.9, 0.06, darkTrim, -11.2, 4.8, -11.99));
  const nBackPipe = cylinder(0.04, 0.04, 4.2, toon(0x6c737b), 8);
  nBackPipe.position.set(-10.4, 2.4, -11.94);
  neighbor.add(nBackPipe);


  /* --------------------------- alley gate ------------------------- */

  const alleyGate = new THREE.Group();
  // wooden fence across the back of the narrow alley
  const gateZ = -11.9;
  for (let i = 0; i < 7; i++) {
    alleyGate.add(box(0.16, 2.1, 0.05, toon(0x514537), -9.95 + i * 0.25, 1.2, gateZ));
  }
  alleyGate.add(box(1.75, 0.08, 0.08, toon(0x40382e), -9.2, 0.55, gateZ + 0.02));
  alleyGate.add(box(1.75, 0.08, 0.08, toon(0x40382e), -9.2, 1.95, gateZ + 0.02));
  const gateLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), basic(0xffdf9f));
  gateLamp.position.set(-9.95, 2.45, gateZ + 0.15);
  alleyGate.add(gateLamp);
  const gateGlow = glowSprite(0xffc77a, 0.9, 0.25);
  gateGlow.position.set(-9.95, 2.45, gateZ + 0.2);
  alleyGate.add(gateGlow);
  root.add(alleyGate);

  // crates + AC in the alley / back of store
  const alleyProps = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const crate = box(0.5, 0.32, 0.4, toon(0x8a5d3b), -9.55, 0.31 + (i % 2) * 0.33, -4.8 + Math.floor(i / 2) * 0.5);
    alleyProps.add(crate);
    alleyProps.add(box(0.52, 0.04, 0.42, toon(0x5f3f29), -9.55, 0.47 + (i % 2) * 0.33, -4.8 + Math.floor(i / 2) * 0.5));
  }
  const acB = box(0.7, 0.55, 0.3, toon(0xcacbc5), -8.55, 0.5, -10.25);
  alleyProps.add(acB);
  const fanB = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 5, 16), toon(0x6f767c));
  fanB.rotation.x = Math.PI / 2;
  fanB.position.set(-8.55, 0.55, -10.08);
  alleyProps.add(fanB);
  root.add(alleyProps);

  /* ----------------------------- tree ----------------------------- */

  const treeGroup = new THREE.Group();
  treeGroup.name = 'tree';
  treeGroup.position.set(-11.15, 0.15, 3.6);
  treeGroup.scale.setScalar(0.72);
  const trunkMat = toon(0x4b3a2f);
  const trunk = cylinder(0.11, 0.17, 2.8, trunkMat, 7);
  trunk.position.y = 1.4;
  treeGroup.add(trunk);
  const branchTips = [
    [0.8, 3.4, 0.2],
    [-0.7, 3.6, -0.3],
    [0.2, 3.9, -0.7],
    [0.4, 3.2, 0.8],
    [-0.3, 2.9, 0.5],
  ];
  for (const [tx, ty, tz] of branchTips) {
    treeGroup.add(tubeBetween([0, 2.5, 0], [tx, ty, tz], 0.045, trunkMat, 4, 5));
  }
  const leafMat = toon(0x315343);
  const leafMat2 = toon(0x3a604b);
  const blobs = [
    { p: [0.8, 3.8, 0.2], s: 0.9, m: leafMat },
    { p: [-0.8, 3.9, -0.2], s: 0.8, m: leafMat2 },
    { p: [0.1, 4.35, -0.6], s: 0.72, m: leafMat },
    { p: [0.5, 3.55, 0.8], s: 0.66, m: leafMat2 },
    { p: [-0.3, 3.35, 0.45], s: 0.6, m: leafMat },
  ];
  for (const b of blobs) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(b.s, 1), b.m);
    leaf.position.set(...b.p);
    leaf.scale.y = 1.25;
    leaf.castShadow = true;
    addOutline(leaf, 0.014);
    treeGroup.add(leaf);
  }
  // tree pit
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 18), toon(0x4a4740));
  pit.position.y = 0.02;
  treeGroup.add(pit);
  root.add(treeGroup);
  shadowMesh(treeGroup, true, true);

  // shrub planters near the store alley / door
  const planterGroup = new THREE.Group();
  function planter(x, z, w = 0.8) {
    const g = new THREE.Group();
    g.position.set(x, 0.15, z);
    g.add(box(w, 0.38, 0.4, toon(0x4b4c48), 0, 0.19, 0));
    g.add(box(w - 0.08, 0.04, 0.32, toon(0x2e2c28), 0, 0.38, 0));
    for (let i = 0; i < 4; i++) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + (i % 2) * 0.04, 0), toon(0x3c634d));
      bush.position.set(-w / 2 + 0.18 + i * ((w - 0.3) / 3), 0.48 + (i % 2) * 0.08, (i % 2 ? 0.06 : -0.04));
      g.add(bush);
    }
    planterGroup.add(g);
  }
  planter(-8.95, -0.35, 0.7);
  planter(-8.8, -1.7, 0.8);
  root.add(planterGroup);

  /* --------------------------- neighbour lights ------------------- */

  const lanternLight = new THREE.PointLight(0xffa45c, 0, 4.2, 2);
  lanternLight.position.set(-11.8, 2.2, 2.85);
  scene.add(lanternLight);

  /* --------------------------- animation -------------------------- */

  rise(tl, rear, { delay: 0.85, duration: 1.25, from: -3.8, ease: Ease.outCubic });
  rise(tl, neighbor, { delay: 1.0, duration: 1.3, from: -4.0, ease: Ease.outCubic });
  rise(tl, alleyGate, { delay: 1.9, duration: 0.8, from: -1.4 });
  rise(tl, alleyProps, { delay: 2.1, duration: 0.7, from: -1.0 });
  rise(tl, treeGroup, { delay: 2.25, duration: 1.0, from: -2.0, ease: Ease.outBack });
  rise(tl, planterGroup, { delay: 2.1, duration: 0.7, from: -0.7, ease: Ease.outBack });

  // neon / lantern power-on
  let envPower = 0;
  tl.add({
    delay: 5.15,
    duration: 1.0,
    onUpdate(t) { envPower = t; },
  });
  const flickWarm = makeFlicker(9);
  ctx.updaters.push((time, dt) => {
    if (envPower <= 0.001) return;
    if (neonBurst > 0) neonBurst = Math.max(0, neonBurst - dt);
    const nb = neonBurst > 0
      ? (Math.sin(time * 41) * Math.sin(time * 17 + 0.6) > 0 ? 1 : 0.16) : 1;
    nf.material.color.setScalar(1.25 * (0.2 + 0.8 * envPower) * nb);
    nfGlow.material.opacity = 0.34 * envPower * nb;
    lanternLight.intensity = 3.5 * envPower * flickWarm(time, 1);
    lanternGlow.material.opacity = 0.34 * envPower * flickWarm(time, 1);
    doorwayGlow.material.opacity = 0.34 * envPower;
    gateGlow.material.opacity = 0.25 * envPower;
    // gentle tree sway
    treeGroup.rotation.z = Math.sin(time * 0.55) * 0.008;
    treeGroup.rotation.x = Math.cos(time * 0.42) * 0.005;
  });

  return { root, lanternLight, treeGroup };
}
