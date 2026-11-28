import * as THREE from 'three';
import {
  addOutline,
  basic,
  box,
  canvasTexture,
  extrudeFlat,
  plane,
  toon,
} from './helpers.js';
import {
  asphaltTexture,
  plaqueTexture,
  roadTextTexture,
  sidewalkTexture,
} from './textures.js';
import { Ease, pop, rise } from './anim.js';

export const LAYOUT = {
  baseSize: 24,
  sidewalkTop: 0.15,
  roadTop: 0.022,
  store: { x0: -8.2, x1: 2.4, z0: -9.6, z1: -1.0, h: 4.55 },
  neighbor: { x0: -12, x1: -10.0, z0: -12, z1: 2.0, h: 6.3 },
  rearBuilding: { x0: -8.0, x1: 6.0, z0: -12, z1: -10.6, h: 7.8 },
  sideRoad: { x0: 6.4, x1: 12 },
  mainRoad: { z0: 4.8, z1: 12 },
  corner: { x: 6.4, z: 4.8, r: 1.2 },
};

const _ = null;

function gutterTexture() {
  return canvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#242a36';
    ctx.fillRect(0, 0, w, h);
    for (let x = 4; x < w; x += 16) {
      ctx.fillStyle = 'rgba(120,132,150,0.65)';
      ctx.fillRect(x, 8, 4, h - 16);
      ctx.fillStyle = 'rgba(8,10,14,0.9)';
      ctx.fillRect(x + 4, 10, 8, h - 20);
      ctx.fillStyle = 'rgba(180,195,215,0.25)';
      ctx.fillRect(x, 8, 1, h - 16);
    }
  }, { repeat: [14, 1] });
}

function drainTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1c212b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130,140,155,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let x = 22; x < w - 20; x += 22) {
      ctx.fillStyle = 'rgba(6,8,12,0.95)';
      ctx.fillRect(x, 22, 12, h - 44);
      ctx.fillStyle = 'rgba(150,165,185,0.35)';
      ctx.fillRect(x, 22, 2, h - 44);
    }
  });
}

function manholeTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2a2f3a';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4f5666';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#3c4352';
    ctx.lineWidth = 3;
    for (let r = 22; r < 116; r += 14) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 24, h / 2 + Math.sin(a) * 24);
      ctx.lineTo(w / 2 + Math.cos(a) * 116, h / 2 + Math.sin(a) * 116);
      ctx.stroke();
    }
    ctx.fillStyle = '#596172';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('星町', w / 2, h / 2 + 8);
  });
}

export function buildWorld(scene, tl) {
  const root = new THREE.Group();
  root.name = 'world';
  scene.add(root);

  const baseMat = toon(0x2c3246, { emissive: 0x090d16, emissiveIntensity: 0.9 });
  const baseMidMat = toon(0x394154, { emissive: 0x0a0e18, emissiveIntensity: 0.9 });
  const topMat = toon(0x222738);
  const asphaltMat = toon(0xa3b0c8, { map: asphaltTexture() });
  const walkTex = sidewalkTexture().clone();
  walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping;
  walkTex.repeat.set(0.46, 0.46);
  walkTex.needsUpdate = true;
  const walkTopMat = toon(0x98a1b4, { map: walkTex });
  const walkSideMat = toon(0x6c7382);
  const whitePaint = new THREE.MeshBasicMaterial({ color: 0xb6c2d2 });
  const greyPaint = new THREE.MeshBasicMaterial({ color: 0x96a3b5 });
  const metalMat = toon(0x6a7486);

  /* ----------------------------- pedestal -------------------------- */

  const lower = extrudeFlat(
    new THREE.Shape([
      new THREE.Vector2(-12.55, -12.55),
      new THREE.Vector2(12.55, -12.55),
      new THREE.Vector2(12.55, 12.55),
      new THREE.Vector2(-12.55, 12.55),
    ]),
    0.58,
    baseMat
  );
  lower.position.y = -1.02;
  lower.receiveShadow = true;
  root.add(lower);

  const upper = extrudeFlat(
    new THREE.Shape([
      new THREE.Vector2(-12.4, -12.4),
      new THREE.Vector2(12.4, -12.4),
      new THREE.Vector2(12.4, 12.4),
      new THREE.Vector2(-12.4, 12.4),
    ]),
    0.44,
    baseMidMat
  );
  upper.position.y = -0.44;
  upper.receiveShadow = true;
  root.add(upper);

  const baseTop = plane(24.74, 24.74, topMat, 0, 0.002, 0);
  baseTop.rotation.x = -Math.PI / 2;
  baseTop.receiveShadow = true;
  root.add(baseTop);

  // wooden display rim + brass inlay around the miniature
  const rimWood = toon(0x4b3a2e, { emissive: 0x0d0806, emissiveIntensity: 0.7 });
  const rimBrass = new THREE.MeshBasicMaterial({ color: 0xa98952 });
  const rimParts = [];
  const rimW = 0.34;
  const rimC = 12.0 + rimW / 2;
  const rimLen = 24.2;
  rimParts.push(box(rimLen, 0.045, rimW, rimWood, 0, 0.025, rimC));
  rimParts.push(box(rimLen, 0.045, rimW, rimWood, 0, 0.025, -rimC));
  rimParts.push(box(rimW, 0.045, rimLen, rimWood, rimC, 0.025, 0));
  rimParts.push(box(rimW, 0.045, rimLen, rimWood, -rimC, 0.025, 0));
  // brass edge line
  for (const sgn of [1, -1]) {
    rimParts.push(box(24.46, 0.018, 0.018, rimBrass, 0, 0.052, sgn * 12.29));
    rimParts.push(box(0.018, 0.018, 24.46, rimBrass, sgn * 12.29, 0.052, 0));
  }
  root.add(...rimParts);
  const baseTrim = [];
  for (const sgn of [1, -1]) {
    baseTrim.push(box(24.5, 0.022, 0.02, rimBrass, 0, -0.055, sgn * 12.405));
    baseTrim.push(box(0.02, 0.022, 24.5, rimBrass, sgn * 12.405, -0.055, 0));
  }
  root.add(...baseTrim);

  // brass nameplate on the front apron
  const plate = box(3.3, 0.4, 0.035, basic(0xffffff, { map: plaqueTexture() }), 0, -0.22, 12.415);
  plate.material.toneMapped = true;
  root.add(plate);
  const plateFrame = box(3.46, 0.5, 0.025, toon(0x8c7045), 0, -0.22, 12.4);
  root.add(plateFrame);

  /* ----------------------------- sidewalk -------------------------- */

  const sp = LAYOUT;
  const shape = new THREE.Shape();
  // note: shape Y maps to -world Z
  shape.moveTo(-12, -4.8);
  shape.lineTo(5.2, -4.8);
  shape.absarc(5.2, -3.6, 1.2, -Math.PI / 2, 0, false);
  shape.lineTo(6.4, 12);
  shape.lineTo(-12, 12);
  shape.closePath();
  const walkGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: false,
    curveSegments: 20,
  });
  walkGeo.rotateX(-Math.PI / 2);
  const sidewalk = new THREE.Mesh(walkGeo, [walkTopMat, walkSideMat]);
  sidewalk.position.y = 0.15;
  // extrudeFlat convention: geometry extends +Y after rotation; position base at 0
  sidewalk.position.y = 0.0;
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // curb edge tube along the street side
  const curbPts = [];
  for (let x = -11.95; x <= 5.2; x += 0.4) curbPts.push(new THREE.Vector3(x, 0.185, 4.78));
  for (let i = 1; i <= 14; i++) {
    const a = (Math.PI / 2) * (1 - i / 14);
    curbPts.push(new THREE.Vector3(5.2 + Math.cos(a) * 1.2, 0.185, 3.58 + Math.sin(a) * 1.2));
  }
  for (let z = 3.58; z >= -11.95; z -= 0.4) curbPts.push(new THREE.Vector3(6.38, 0.185, z));
  const curbCurve = new THREE.CatmullRomCurve3(curbPts);
  const curbGeo = new THREE.TubeGeometry(curbCurve, 150, 0.075, 5, false);
  const curb = new THREE.Mesh(curbGeo, toon(0xaeb7c4));
  curb.receiveShadow = true;
  root.add(curb);

  /* ----------------------------- roads ----------------------------- */

  const road1 = plane(24, 7.2, asphaltMat, 0, sp.roadTop, 8.4);
  road1.rotation.x = -Math.PI / 2;
  road1.receiveShadow = true;
  root.add(road1);

  const road2 = plane(5.6, 24, asphaltMat, 9.2, sp.roadTop + 0.002, 0);
  road2.rotation.x = -Math.PI / 2;
  road2.receiveShadow = true;
  root.add(road2);

  const inter = plane(5.6, 7.2, asphaltMat, 9.2, sp.roadTop + 0.004, 8.4);
  inter.rotation.x = -Math.PI / 2;
  inter.receiveShadow = true;
  root.add(inter);

  /* ----------------------------- gutters --------------------------- */

  const gutterMat = new THREE.MeshBasicMaterial({ map: gutterTexture() });
  const gutter1 = plane(16.8, 0.34, gutterMat, -2.8, sp.roadTop + 0.012, 5.12);
  gutter1.rotation.x = -Math.PI / 2;
  root.add(gutter1);
  const gutter2 = plane(0.34, 15.4, gutterMat, 6.7, sp.roadTop + 0.014, -4.2);
  gutter2.rotation.x = -Math.PI / 2;
  root.add(gutter2);

  const drainMat = new THREE.MeshBasicMaterial({ map: drainTexture() });
  const grate1 = plane(0.78, 0.42, drainMat, 4.6, sp.roadTop + 0.02, 5.1);
  grate1.rotation.x = -Math.PI / 2;
  root.add(grate1);
  const grate2 = plane(0.42, 0.78, drainMat, 6.68, sp.roadTop + 0.022, -1.4);
  grate2.rotation.x = -Math.PI / 2;
  root.add(grate2);
  const grate3 = plane(0.78, 0.42, drainMat, -6.4, sp.roadTop + 0.02, 5.1);
  grate3.rotation.x = -Math.PI / 2;
  root.add(grate3);

  /* ---------------------------- markings --------------------------- */

  const paint = new THREE.Group();
  paint.name = 'markings';
  root.add(paint);

  const stripeMat = whitePaint;
  const addStripe = (w, d, x, z, rot = 0) => {
    const m = plane(w, d, stripeMat, x, sp.roadTop + 0.018, z);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    paint.add(m);
    return m;
  };

  // crosswalk over main road (walking north-south)
  for (let i = 0; i < 5; i++) {
    addStripe(3.7, 0.46, 2.6, 5.35 + i * 0.98);
  }
  // crosswalk over side road (walking east-west)
  for (let i = 0; i < 4; i++) {
    addStripe(0.46, 3.5, 6.85 + i * 1.02, 2.0);
  }

  // center dashed lines
  for (let x = -11.6; x < 12; x += 3.2) {
    if (x > -1 && x < 6.2) continue;
    addStripe(1.7, 0.14, x, 8.3);
  }
  for (let z = -11.6; z < 12; z += 3.2) {
    if (z > -1.5 && z < 5.2) continue;
    addStripe(0.14, 1.7, 9.25, z);
  }

  // stop lines
  addStripe(0.3, 3.2, 5.42, 7.2);
  addStripe(3.2, 0.3, 8.05, 4.4);

  // parking bay on the side road
  const bay = { x0: 6.62, x1: 8.42, z0: -8.4, z1: -3.7 };
  addStripe(0.1, bay.z1 - bay.z0, bay.x0, (bay.z0 + bay.z1) / 2);
  addStripe(0.1, bay.z1 - bay.z0, bay.x1, (bay.z0 + bay.z1) / 2);
  addStripe(bay.x1 - bay.x0, 0.1, (bay.x0 + bay.x1) / 2, bay.z1);
  addStripe(bay.x1 - bay.x0, 0.1, (bay.x0 + bay.x1) / 2, bay.z0);
  // wheel stop
  paint.add(box(1.5, 0.09, 0.18, toon(0xb0b6be), (bay.x0 + bay.x1) / 2, 0.06, bay.z0 + 0.45));

  // 止まれ
  const tomare = plane(2.2, 1.1, new THREE.MeshBasicMaterial({
    map: roadTextTexture('止まれ'),
    transparent: true,
    depthWrite: false,
  }), -2.0, sp.roadTop + 0.022, 7.35);
  tomare.rotation.x = -Math.PI / 2;
  tomare.scale.x = -1;
  paint.add(tomare);

  // straight arrow
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.18, -1.1);
  arrowShape.lineTo(0.18, -1.1);
  arrowShape.lineTo(0.18, 0.2);
  arrowShape.lineTo(0.55, 0.2);
  arrowShape.lineTo(0, 1.2);
  arrowShape.lineTo(-0.55, 0.2);
  arrowShape.lineTo(-0.18, 0.2);
  arrowShape.closePath();
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), whitePaint);
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.set(9.4, sp.roadTop + 0.023, 10.3);
  paint.add(arrow);

  // manholes
  const mhMat = new THREE.MeshBasicMaterial({ map: manholeTexture() });
  const mh1 = plane(1.25, 1.25, mhMat, 9.0, sp.roadTop + 0.024, 6.1);
  mh1.rotation.x = -Math.PI / 2;
  paint.add(mh1);
  const mh2 = plane(0.92, 0.92, mhMat, -1.0, sp.roadTop + 0.024, 10.2);
  mh2.rotation.x = -Math.PI / 2;
  paint.add(mh2);

  /* --------------------- base edge details ------------------------- */

  // slim guardrail at the outer edge of the far street corner? keep edges clean.
  // small tactile paving strip at the corner ramp
  const tactileMat = basic(0xd9c25c);
  for (let i = 0; i < 6; i++) {
    const t = plane(0.72, 0.18, tactileMat, 5.5 + (i % 2) * 0.38, sp.roadTop + 0.02, 4.55 + Math.floor(i / 2) * 0.2);
    t.rotation.x = -Math.PI / 2;
    paint.add(t);
  }

  /* --------------------------- animation --------------------------- */

  rise(tl, lower, { delay: 0.05, duration: 1.2, from: -2.2, ease: Ease.outCubic });
  upper.visible = false;
  const upperY = upper.position.y;
  tl.add({
    delay: 0.2,
    duration: 1.1,
    onStart() { upper.visible = true; },
    onUpdate(t) { upper.position.y = upperY - 2.0 * (1 - t); },
    onComplete() { upper.position.y = upperY; },
  });
  // base top and trims pop with the base
  [baseTop, ...rimParts, ...baseTrim, plate, plateFrame].forEach((o) => {
    o.visible = false;
    tl.add({
      delay: 0.75,
      duration: 0.5,
      onStart() { o.visible = true; },
    });
  });

  rise(tl, sidewalk, { delay: 0.55, duration: 0.9, from: -1.0 });
  rise(tl, curb, { delay: 0.95, duration: 0.7, from: -0.8 });
  [road1, road2, inter].forEach((r, i) => rise(tl, r, { delay: 0.45 + i * 0.08, duration: 0.8, from: -0.9 }));
  [gutter1, gutter2, grate1, grate2, grate3].forEach((g, i) => rise(tl, g, { delay: 0.95 + i * 0.04, duration: 0.5, from: -0.5 }));

  // paint appears with a little wipe/pop
  paint.visible = false;
  tl.add({
    delay: 1.3,
    duration: 0.7,
    onStart() { paint.visible = true; },
    onUpdate(t) {
      paint.children.forEach((m, i) => {
        const l = Math.max(0.0001, Math.min(1, t * 1.5 - i * 0.012));
        m.scale.setScalar(0.2 + 0.8 * l);
      });
    },
    onComplete() {
      paint.children.forEach((m) => m.scale.setScalar(1));
    },
  });

  return { root, baseMat, topMat, walkTopMat, asphaltMat, whitePaint };
}
