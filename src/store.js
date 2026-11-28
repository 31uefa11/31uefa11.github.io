import * as THREE from 'three';
import {
  addOutline,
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
  toonGradient,
  tubeBetween,
} from './helpers.js';
import {
  fasciaTexture,
  fasciaWideTexture,
  floorTexture,
  fridgeTexture,
  hotSignTexture,
  magazineTexture,
  matTexture,
  dropletTexture,
  posterTexture,
  steamTexture,
  windowReflectionTexture,
} from './textures.js';
import { Ease, makeFlicker, pop, rise } from './anim.js';
import { LAYOUT } from './world.js';

const X0 = LAYOUT.store.x0;
const X1 = LAYOUT.store.x1;
const Z0 = LAYOUT.store.z0;
const Z1 = LAYOUT.store.z1;
const FLOOR = 0.22;
const CEIL = 3.05;
const WALL_TOP = 3.62;
const SIGN_TOP = 4.56;

const WARM = 0xffe6b8;
const WARM_DEEP = 0xffc478;

function priceStripTexture() {
  return canvasTexture(1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f7f4ea';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = 8 + i * 39;
      const col = ['#f4dc62', '#ffb1b1', '#a9e1ff', '#b7e7ad', '#f7f4ea'][i % 5];
      ctx.fillStyle = col;
      roundRect(ctx, x, 12, 30, 40, 3);
      ctx.fill();
      ctx.fillStyle = '#2b3440';
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${i * 7 + 98}`, x + 15, 36);
      ctx.fillStyle = 'rgba(30,40,55,0.45)';
      ctx.fillRect(x + 4, 44, 22, 3);
    }
  }, { repeat: [2, 1] });
}

function cigaretteTexture() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f6eedb');
    bg.addColorStop(1, '#d9cdb5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f4c58';
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = '#fff4df';
    ctx.font = `800 42px ${JP_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('たばこ  TAX FREE', 24, 52);
    ctx.textAlign = 'right';
    ctx.font = `700 24px ${JP_FONT}`;
    ctx.fillText('20歳未満の方はご遠慮ください', w - 20, 50);
    const colors = ['#e25348', '#3b77b7', '#e5b543', '#65a564', '#8a5ea8', '#e8e2d0', '#c96c33', '#d8c34c', '#5a8fa8', '#c76b8c'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 12; c++) {
        const x = 24 + c * 82;
        const y = 100 + r * 100;
        ctx.fillStyle = 'rgba(40,40,40,0.22)';
        ctx.fillRect(x + 4, y + 5, 68, 84);
        ctx.fillStyle = colors[(r * 7 + c * 3) % colors.length];
        ctx.fillRect(x, y, 68, 84);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(x, y + 10, 68, 26);
        ctx.fillStyle = shadeHex(colors[(r * 7 + c * 3) % colors.length], -0.3);
        ctx.font = '700 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOSHI', x + 34, y + 27);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 5, y + 42, 58, 4);
        ctx.fillRect(x + 5, y + 54, 40, 4);
      }
      ctx.fillStyle = 'rgba(80,70,55,0.35)';
      ctx.fillRect(16, 188 + r * 100, w - 32, 6);
    }
    grainLocal(ctx, w, h, 40);
  });
}

function shadeHex(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}

function grainLocal(ctx, w, h, seed) {
  let s = seed * 131;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.015 + rnd() * 0.035})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function signPanelTexture(text, sub, bg = '#1e5f63', fg = '#fff6e2', accent = '#ffd06e') {
  return canvasTexture(768, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.globalAlpha = 1;
    ctx.fillStyle = accent;
    ctx.fillRect(34, 46, 10, h - 92);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = `800 86px ${JP_FONT}`;
    ctx.fillText(text, w / 2, 126);
    ctx.font = `600 32px ${JP_FONT}`;
    ctx.globalAlpha = 0.8;
    ctx.fillText(sub, w / 2, 192);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = w / 2 - 40 + i * 20;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x, 222, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function smallLabelTexture(text, sub, bg = '#f4ecda', fg = '#1d4f5a') {
  return canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(40,70,80,0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = `800 60px ${JP_FONT}`;
    ctx.fillText(text, w / 2, 76);
    ctx.font = `500 22px ${JP_FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.fillText(sub, w / 2, 106);
  });
}

function doorStickerTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,247,230,0.92)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 200, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c7e77';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 188, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1c7e77';
    drawStar(ctx, w / 2, 210, 82, 24);
    ctx.fill();
    ctx.fillStyle = '#173a4a';
    ctx.textAlign = 'center';
    ctx.font = `900 66px ${JP_FONT}`;
    ctx.fillText('HOSHI', w / 2, 350);
    ctx.fillText('MART', w / 2, 418);
    ctx.fillStyle = '#1c7e77';
    ctx.font = `600 26px ${JP_FONT}`;
    ctx.fillText('星町一丁目店', w / 2, 462);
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

export function buildStore(scene, tl, ctx) {
  const root = new THREE.Group();
  root.name = 'store';
  scene.add(root);

  /* ----------------------------- materials ------------------------- */

  const extWall = toon(0xd6c9b2);
  const extDark = toon(0x28313c);
  const headerMat = toon(0x1a4e51);
  const ceilingMat = toon(0xe1d8c5);
  const innerWall = toon(0xe9dfcb);
  const frameMat = toon(0xaab4c1);
  const darkFrame = toon(0x343e4b);
  const floorMat = toon(0xcfc4ae, { map: floorTexture() });
  const shelfMat = toon(0xcfc2a9);
  const shelfEdge = toon(0xbfae91);
  const counterMat = toon(0xf2ebdc);
  const counterTopMat = toon(0xd7c7a7);
  const accentTeal = toon(0x238579);
  const accentCoral = toon(0xf07a6a);
  const stainSteel = toon(0x9ba4ad);

  const glassMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xbfe0ff) },
      uOpacity: { value: 0.075 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        float a = uOpacity + f * 0.32;
        vec3 col = uColor * (0.42 + f * 0.9);
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const signMat = new THREE.MeshBasicMaterial({ map: fasciaWideTexture() });
  const sideSignMat = new THREE.MeshBasicMaterial({ map: fasciaTexture() });

  const addGlass = (w, h, x, y, z, ry = 0) => {
    const m = plane(w, h, glassMat, x, y, z);
    m.rotation.y = ry;
    m.renderOrder = 2;
    root.add(m);
    return m;
  };

  /* ------------------------------- floor --------------------------- */

  const floorGroup = group(0, FLOOR - 0.09, 0);
  const slab = box(X1 - X0 - 0.1, 0.18, Z1 - Z0 - 0.1, floorMat, (X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  slab.receiveShadow = true;
  floorGroup.add(slab);
  // kick plate
  const kick = box(X1 - X0 - 0.06, 0.12, 0.1, extDark, (X0 + X1) / 2, 0.02, Z1 - 0.12);
  floorGroup.add(kick);
  root.add(floorGroup);

  /* ------------------------------- shell --------------------------- */

  const shell = new THREE.Group();
  root.add(shell);

  const backWall = box(X1 - X0 + 0.22, WALL_TOP - 0.15, 0.22, extWall, (X0 + X1) / 2, (WALL_TOP + 0.15) / 2, Z0);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  shell.add(backWall);

  const leftWall = box(0.22, WALL_TOP - 0.15, Z1 - Z0, extWall, X0, (WALL_TOP + 0.15) / 2, (Z0 + Z1) / 2);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  shell.add(leftWall);

  const rightSolid = box(0.22, WALL_TOP - 0.15, 4.85, extWall, X1 - 0.11, (WALL_TOP + 0.15) / 2, -7.175);
  rightSolid.receiveShadow = true;
  rightSolid.castShadow = true;
  shell.add(rightSolid);

  // interior wall skins
  const innerBack = box(X1 - X0 - 0.1, CEIL - FLOOR + 0.1, 0.03, innerWall, (X0 + X1) / 2, (CEIL + FLOOR) / 2, Z0 + 0.13);
  shell.add(innerBack);
  const innerLeft = box(0.03, CEIL - FLOOR + 0.1, Z1 - Z0 - 0.1, innerWall, X0 + 0.13, (CEIL + FLOOR) / 2, (Z0 + Z1) / 2);
  shell.add(innerLeft);

  // dark base skirt outside
  const skirtFront = box(X1 - X0 + 0.06, 0.34, 0.08, extDark, (X0 + X1) / 2, 0.32, Z1 + 0.045);
  shell.add(skirtFront);
  const skirtLeft = box(0.08, 0.34, Z1 - Z0, extDark, X0 - 0.14, 0.32, (Z0 + Z1) / 2);
  shell.add(skirtLeft);
  const skirtBack = box(X1 - X0 + 0.06, 0.34, 0.08, extDark, (X0 + X1) / 2, 0.32, Z0 - 0.14);
  shell.add(skirtBack);
  const skirtRight = box(0.08, 0.34, 4.85, extDark, X1 + 0.03, 0.32, -7.175);
  shell.add(skirtRight);

  // front facade header + sill
  const frontHeader = box(X1 - X0 + 0.06, WALL_TOP - CEIL, 0.26, headerMat, (X0 + X1) / 2, (WALL_TOP + CEIL) / 2, Z1);
  frontHeader.receiveShadow = true;
  frontHeader.castShadow = true;
  shell.add(frontHeader);
  const frontHeaderTrim = box(X1 - X0 + 0.1, 0.06, 0.3, extDark, (X0 + X1) / 2, CEIL + 0.035, Z1);
  shell.add(frontHeaderTrim);
  const frontSill = box(X1 - X0 + 0.06, 0.3, 0.26, toon(0x5d6674), (X0 + X1) / 2, 0.3, Z1);
  shell.add(frontSill);

  // right facade header/sill over glass
  const rightHeader = box(0.26, WALL_TOP - CEIL, 3.7, headerMat, X1, (WALL_TOP + CEIL) / 2, -2.95);
  rightHeader.receiveShadow = true;
  shell.add(rightHeader);
  const rightHeaderTrim = box(0.3, 0.06, 3.74, extDark, X1, CEIL + 0.035, -2.95);
  shell.add(rightHeaderTrim);
  const rightSill = box(0.26, 0.3, 3.7, toon(0x5d6674), X1, 0.3, -2.95);
  shell.add(rightSill);

  // corner column
  const cornerPost = box(0.26, WALL_TOP - 0.15, 0.26, extDark, X1 - 0.02, (WALL_TOP + 0.15) / 2, Z1 - 0.02);
  cornerPost.castShadow = true;
  shell.add(cornerPost);

  // roof slab
  const roof = box(X1 - X0 + 0.5, 0.18, Z1 - Z0 + 0.4, toon(0x4a515e), (X0 + X1) / 2, WALL_TOP + 0.03, (Z0 + Z1) / 2 + 0.02);
  roof.castShadow = true;
  roof.receiveShadow = true;
  shell.add(roof);
  // parapet
  const parapetMat = toon(0x3e4652);
  const p1 = box(X1 - X0 + 0.5, 0.24, 0.12, parapetMat, (X0 + X1) / 2, WALL_TOP + 0.18, Z0 - 0.13);
  const p2 = box(0.12, 0.24, Z1 - Z0 + 0.4, parapetMat, X0 - 0.22, WALL_TOP + 0.18, (Z0 + Z1) / 2);
  const p3 = box(0.12, 0.24, 4.9, parapetMat, X1 + 0.2, WALL_TOP + 0.18, -7.15);
  shell.add(p1, p2, p3);

  // interior ceiling
  const ceiling = box(X1 - X0 - 0.06, 0.1, Z1 - Z0 - 0.06, ceilingMat, (X0 + X1) / 2, CEIL + 0.05, (Z0 + Z1) / 2);
  shell.add(ceiling);

  // outline the major masses
  [backWall, leftWall, rightSolid, frontHeader, roof, cornerPost].forEach((m) => addOutline(m, 0.016));

  /* ------------------------------ signage -------------------------- */

  const signGroup = new THREE.Group();
  root.add(signGroup);

  const signBackMat = toon(0x2b3441);
  const signSideMat = toon(0xd8cbb3);
  const frontBandBack = new THREE.Mesh(
    new THREE.BoxGeometry(X1 - X0 + 0.3, 0.98, 0.2),
    [signSideMat, signSideMat, signSideMat, signSideMat, toon(0xf6eedb), signBackMat]
  );
  frontBandBack.position.set((X0 + X1) / 2, (WALL_TOP + SIGN_TOP) / 2, Z1 - 0.02);
  frontBandBack.castShadow = true;
  signGroup.add(frontBandBack);
  const frontFace = plane(X1 - X0 + 0.12, 0.9, signMat, (X0 + X1) / 2, (WALL_TOP + SIGN_TOP) / 2, Z1 + 0.088);
  frontFace.name = 'signFace';
  signGroup.add(frontFace);
  addOutline(frontBandBack, 0.018);

  const bandTop = box(X1 - X0 + 0.42, 0.07, 0.32, toon(0x313b46), (X0 + X1) / 2, SIGN_TOP + 0.035, Z1 - 0.03);
  signGroup.add(bandTop);

  // right-side fascia above the glass
  const sideBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.95, 3.72),
    [toon(0xf6eedb), signBackMat, signSideMat, signSideMat, signSideMat, signSideMat]
  );
  sideBack.position.set(X1 + 0.0, (WALL_TOP + SIGN_TOP) / 2 - 0.01, -2.94);
  sideBack.castShadow = true;
  signGroup.add(sideBack);
  const sideFace = plane(3.66, 0.87, sideSignMat, X1 + 0.105, (WALL_TOP + SIGN_TOP) / 2 - 0.01, -2.94);
  sideFace.rotation.y = Math.PI / 2;
  signGroup.add(sideFace);
  addOutline(sideBack, 0.018);
  const sideTop = box(0.32, 0.07, 3.86, toon(0x313b46), X1 + 0.02, SIGN_TOP + 0.03, -2.94);
  signGroup.add(sideTop);


  // subtle under-sign light strip
  const signStrip = box(X1 - X0, 0.035, 0.045, basic(0xfff0d0), (X0 + X1) / 2, WALL_TOP + 0.02, Z1 + 0.09);
  signGroup.add(signStrip);

  // interaction volumes
  const signHit = makeHitBox(X1 - X0 + 0.1, 0.95, 0.6, (X0 + X1) / 2, (WALL_TOP + SIGN_TOP) / 2, Z1 + 0.34);
  signHit.name = 'hitSign';
  root.add(signHit);
  let signBurst = 0;
  ctx.addInteraction(signHit, () => { signBurst = 2.4; });
  const windowHit = makeHitBox(7.0, 2.5, 0.5, -4.1, 1.65, Z1 + 0.32);
  windowHit.name = 'hitWindow';
  root.add(windowHit);
  let interiorBurst = 0;
  ctx.addInteraction(windowHit, () => { interiorBurst = 2.2; });

  /* ---------------------------- storefront glass ------------------- */

  const glassGroup = new THREE.Group();
  root.add(glassGroup);

  const gy0 = 0.44;
  const gy1 = 3.02;
  const gh = gy1 - gy0;
  const gyc = (gy0 + gy1) / 2;

  // fixed front panes
  const frontPaneEdges = [-8.0, -6.0, -4.0, -2.0, 0.0];
  for (let i = 0; i < frontPaneEdges.length - 1; i++) {
    const a = frontPaneEdges[i];
    const b = frontPaneEdges[i + 1];
    const pane = plane(b - a - 0.03, gh, glassMat, (a + b) / 2, gyc, Z1 + 0.01);
    pane.renderOrder = 2;
    glassGroup.add(pane);
    // mullion
    const m = box(0.075, gh, 0.1, frameMat, b, gyc, Z1 + 0.015);
    glassGroup.add(m);
  }
  const edgeL = box(0.075, gh, 0.1, frameMat, -8.04, gyc, Z1 + 0.015);
  glassGroup.add(edgeL);

  // door opening x 0.05 .. 2.16
  const doorFrameL = box(0.1, gh + 0.05, 0.14, darkFrame, 0.1, gyc, Z1 + 0.02);
  const doorFrameR = box(0.1, gh + 0.05, 0.14, darkFrame, 2.16, gyc, Z1 + 0.02);
  const doorHeader = box(2.2, 0.12, 0.16, darkFrame, 1.13, 3.0, Z1 + 0.02);
  const doorTrack = box(2.2, 0.04, 0.24, darkFrame, 1.13, 0.43, Z1 + 0.03);
  glassGroup.add(doorFrameL, doorFrameR, doorHeader, doorTrack);

  const door = new THREE.Group();
  glassGroup.add(door);
  const panelW = 1.0;
  const makeDoorPanel = (cx, zOff) => {
    const g = new THREE.Group();
    const fr = [
      box(panelW, 0.06, 0.045, frameMat, 0, 1.26, 0),
      box(panelW, 0.06, 0.045, frameMat, 0, -1.24, 0),
      box(0.06, 2.56, 0.045, frameMat, -panelW / 2 + 0.03, 0.01, 0),
      box(0.06, 2.56, 0.045, frameMat, panelW / 2 - 0.03, 0.01, 0),
    ];
    fr.forEach((m) => g.add(m));
    const glass = plane(panelW - 0.12, 2.45, glassMat, 0, 0.01, 0.008);
    glass.renderOrder = 3;
    g.add(glass);
    // handle
    const handle = box(0.035, 0.72, 0.035, stainSteel, -panelW / 2 + 0.12, 0.0, 0.06);
    g.add(handle);
    const handleB = box(0.035, 0.72, 0.035, stainSteel, -panelW / 2 + 0.12, 0.0, -0.06);
    g.add(handleB);
    g.position.set(cx, 1.73 - 0.0, Z1 - 0.02 + zOff);
    return g;
  };
  const panelL = makeDoorPanel(0.61, 0.0);
  const panelR = makeDoorPanel(1.61, 0.08);
  panelL.name = 'doorLeft';
  panelR.name = 'doorRight';
  door.add(panelL, panelR);
  // door sticker
  const sticker = plane(0.52, 0.52, new THREE.MeshBasicMaterial({
    map: doorStickerTexture(), transparent: true, depthWrite: false,
  }), 1.78, 2.2, Z1 + 0.115);
  sticker.renderOrder = 4;
  sticker.position.set(0.17, 0.47, 0.055);
  panelR.add(sticker);

  // side fixed panes
  const sideEdges = [-4.72, -2.95, -1.18];
  for (let i = 0; i < sideEdges.length - 1; i++) {
    const a = sideEdges[i];
    const b = sideEdges[i + 1];
    const g = plane(b - a, gh, glassMat, X1 + 0.012, gyc, (a + b) / 2);
    g.rotation.y = Math.PI / 2;
    g.renderOrder = 2;
    glassGroup.add(g);
    const m = box(0.1, gh, 0.075, frameMat, X1 + 0.016, gyc, b);
    glassGroup.add(m);
  }
  glassGroup.add(box(0.1, gh, 0.075, frameMat, X1 + 0.016, gyc, -1.18));
  glassGroup.add(box(0.1, gh, 0.075, frameMat, X1 + 0.016, gyc, -4.72));

  // window sticker posters (outside face)
  const decal = (kind, x, y, z, w, h, ry = 0) => {
    const m = plane(w, h, new THREE.MeshBasicMaterial({
      map: posterTexture(kind),
      transparent: true,
      depthWrite: false,
    }), x, y, z);
    m.rotation.y = ry;
    m.renderOrder = 3;
    glassGroup.add(m);
    return m;
  };
  decal('oden', -6.9, 1.34, Z1 + 0.055, 0.62, 0.92);
  decal('coffee', -4.55, 1.3, Z1 + 0.055, 0.6, 0.89);
  decal('karaage', -2.65, 1.28, Z1 + 0.055, 0.58, 0.86);
  decal('new', X1 + 0.06, 1.35, -2.0, 0.6, 0.89, Math.PI / 2);
  decal('atm', X1 + 0.06, 1.3, -3.8, 0.56, 0.84, Math.PI / 2);

  // interaction: automatic sliding door
  const doorHit = makeHitBox(2.0, 2.6, 0.5, 1.13, 1.65, Z1 + 0.32);
  doorHit.name = 'hitDoor';
  root.add(doorHit);
  const doorState = { target: 0, open: 0 };
  ctx.addInteraction(doorHit, () => {
    doorState.target = doorState.target > 0.5 ? 0 : 1;
  });
  const doorSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 2.4),
    new THREE.MeshBasicMaterial({
      map: glowTexture(), color: 0xffd39a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  doorSpill.rotation.x = -Math.PI / 2;
  doorSpill.position.set(1.13, 0.159, Z1 + 1.0);
  doorSpill.renderOrder = 1;
  root.add(doorSpill);

  // anime glass sheen — a faint diagonal reflection band across the panes
  const sheenTex = canvasTexture(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(0, h, w, 0);
    g.addColorStop(0, 'rgba(190,225,255,0)');
    g.addColorStop(0.36, 'rgba(205,235,255,0.42)');
    g.addColorStop(0.46, 'rgba(235,246,255,0.60)');
    g.addColorStop(0.54, 'rgba(205,235,255,0.24)');
    g.addColorStop(0.72, 'rgba(190,225,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // droplet sparkles
    let s = 8;
    const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    for (let i = 0; i < 44; i++) {
      const x = rnd() * w; const y = rnd() * h; const r = 0.8 + rnd() * 2.4;
      c.fillStyle = 'rgba(255,255,255,0.26)';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  });
  const sheenMat = new THREE.MeshBasicMaterial({
    map: sheenTex, transparent: true, opacity: 0.21,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sheenFront = plane(7.6, 2.5, sheenMat, -4.4, 1.7, Z1 + 0.07);
  sheenFront.renderOrder = 4;
  glassGroup.add(sheenFront);
  const sheenSide = plane(3.4, 2.5, sheenMat, X1 + 0.07, 1.7, -2.9);
  sheenSide.rotation.y = Math.PI / 2;
  sheenSide.renderOrder = 4;
  glassGroup.add(sheenSide);
  // raindrops clinging to the glass
  const dropletMat = new THREE.MeshBasicMaterial({
    map: dropletTexture(), transparent: true, opacity: 0.18,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const dropsFront = plane(7.8, 2.6, dropletMat, -4.2, 1.7, Z1 + 0.08);
  dropsFront.renderOrder = 5;
  glassGroup.add(dropsFront);
  const dropsSide = plane(3.4, 2.6, dropletMat, X1 + 0.08, 1.7, -2.9);
  dropsSide.rotation.y = Math.PI / 2;
  dropsSide.renderOrder = 5;
  glassGroup.add(dropsSide);

  /* ---------------------------- interior --------------------------- */

  const interior = new THREE.Group();
  interior.name = 'interior';
  root.add(interior);

  // ceiling light strips
  const stripMat = basic(0xfff8e6);
  const strips = new THREE.Group();
  const stripXs = [-6.3, -4.0, -1.7, 0.6];
  for (const x of stripXs) {
    const s = box(0.13, 0.045, 6.6, stripMat, x, CEIL - 0.035, -5.1);
    strips.add(s);
  }
  // ceiling panels / vents
  for (let i = 0; i < 3; i++) {
    strips.add(box(1.25, 0.04, 1.25, toon(0xece5d6), -5.6 + i * 3.0, CEIL - 0.03, -8.4));
  }
  interior.add(strips);

  // front window magazine rack
  const magGroup = new THREE.Group();
  magGroup.position.y = FLOOR;
  const magBase = box(3.2, 0.5, 0.5, shelfMat, -6.1, 0.25, -1.55);
  magGroup.add(magBase);
  const magBoard = box(3.2, 1.0, 0.06, shelfMat, -6.1, 0.84, -1.66);
  magBoard.rotation.x = -0.24;
  magGroup.add(magBoard);
  const magFace = plane(3.05, 0.94, new THREE.MeshBasicMaterial({ map: magazineTexture() }), -6.1, 0.86, -1.60);
  magFace.rotation.x = -0.24;
  magGroup.add(magFace);
  for (let i = 0; i < 5; i++) {
    magGroup.add(box(0.08, 0.45, 0.56, shelfEdge, -7.55 + i * 0.72, 0.22, -1.6));
  }
  magGroup.add(box(3.3, 0.08, 0.62, shelfEdge, -6.1, 1.38, -1.72).rotateX(-0.24));
  interior.add(magGroup);

  /* --- shelf rows --- */

  const prodGeo = new THREE.BoxGeometry(0.155, 0.2, 0.115);
  const prodMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGradient() });
  const palette = [0xffc94d, 0xff6b6b, 0x7ec8ff, 0x8fe2a8, 0xf4f0e2, 0xc7a0ff, 0xff9a56, 0xffb3cd, 0x4ecdc4, 0xffe28a, 0xf2f2f2, 0xd9805e];
  const dummy = new THREE.Object3D();
  const priceTex = priceStripTexture();

  function makeShelves(width, x, z, seed) {
    const g = new THREE.Group();
    g.position.set(x, FLOOR, z);
    const plinth = box(width, 0.14, 0.7, shelfEdge, 0, 0.07, 0);
    g.add(plinth);
    const ends = [-width / 2 + 0.03, width / 2 - 0.03];
    ends.forEach((ex) => {
      g.add(box(0.06, 1.55, 0.7, shelfMat, ex, 0.78, 0));
    });
    g.add(box(0.06, 1.55, 0.7, shelfMat, 0, 0.78, 0));
    // back-to-back boards
    const tiers = [0.45, 0.9, 1.35];
    tiers.forEach((ty) => {
      g.add(box(width - 0.06, 0.045, 0.68, shelfMat, 0, ty, 0));
      g.add(box(width - 0.06, 0.04, 0.71, shelfEdge, 0, ty - 0.035, 0));
      // price strips front and back
      const pf = box(width - 0.1, 0.07, 0.012, new THREE.MeshBasicMaterial({ map: priceTex }), 0, ty + 0.02, 0.35);
      const pb = box(width - 0.1, 0.07, 0.012, new THREE.MeshBasicMaterial({ map: priceTex }), 0, ty + 0.02, -0.35);
      g.add(pf, pb);
    });
    // top display
    g.add(box(width - 0.06, 0.04, 0.58, shelfMat, 0, 1.55, 0));

    const capacity = Math.ceil(width / 0.19) * 3 * 4;
    const inst = new THREE.InstancedMesh(prodGeo, prodMat, capacity);
    inst.frustumCulled = false;
    let count = 0;
    let ri = seed;
    const nextRand = () => {
      ri = (ri * 1664525 + 1013904223) % 4294967296;
      return ri / 4294967296;
    };
    for (const ty of tiers) {
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          for (let i = 0; i < Math.floor(width / 0.2) - 1; i++) {
            if (nextRand() < 0.12) continue;
            const xx = -width / 2 + 0.18 + i * 0.2 + (nextRand() - 0.5) * 0.03;
            const zz = side * (0.12 + row * 0.155);
            const sy = 0.75 + nextRand() * 0.55;
            dummy.position.set(xx, ty + 0.025 + 0.1 * sy, zz);
            dummy.rotation.set(0, (nextRand() - 0.5) * 0.15, 0);
            dummy.scale.set(0.82 + nextRand() * 0.3, sy, 0.9);
            dummy.updateMatrix();
            inst.setMatrixAt(count, dummy.matrix);
            inst.setColorAt(count, new THREE.Color(palette[Math.floor(nextRand() * palette.length)]));
            count++;
          }
        }
      }
    }
    inst.count = count;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    const productRoot = new THREE.Group();
    productRoot.add(inst);
    g.add(productRoot);
    // endcap promo boxes
    const promoColors = [0xffd257, 0xff7e7e, 0x79c9f5];
    for (let i = 0; i < 4; i++) {
      const b = box(0.22, 0.3, 0.22, toon(promoColors[i % 3]), -width / 2 - 0.14 + (i % 2) * 0.02, 0.9 + Math.floor(i / 2) * 0.34, -0.2 + (i % 2) * 0.4);
      productRoot.add(b);
    }
    return { g, productRoot };
  }

  const shelfA = makeShelves(5.4, -4.2, -4.0, 11);
  const shelfB = makeShelves(4.4, -4.9, -5.95, 29);
  interior.add(shelfA.g, shelfB.g);

  // hero items: onigiri tray on shelf A, bento boxes on shelf B
  const heroItems = new THREE.Group();
  // triangular onigiri with nori band
  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0.1);
  triShape.quadraticCurveTo(0.045, 0.1, 0.09, 0.01);
  triShape.quadraticCurveTo(0.11, -0.06, 0.055, -0.085);
  triShape.lineTo(-0.055, -0.085);
  triShape.quadraticCurveTo(-0.11, -0.06, -0.09, 0.01);
  triShape.quadraticCurveTo(-0.045, 0.1, 0, 0.1);
  const oniGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
  oniGeo.center();
  const oniMat = toon(0xfaf6ea);
  const noriMat = toon(0x1e2a2a);
  for (let i = 0; i < 6; i++) {
    const oni = new THREE.Mesh(oniGeo, oniMat);
    oni.position.set(-4.2 + (-1.6 + (i % 3) * 0.28), FLOOR + 1.66, -4.0 + (i < 3 ? 0.22 : -0.22));
    oni.rotation.y = Math.PI;
    heroItems.add(oni);
    const nori = box(0.1, 0.09, 0.015, noriMat, oni.position.x, oni.position.y - 0.02, oni.position.z + 0.035);
    heroItems.add(nori);
  }
  // bento boxes on shelf B
  const bentoCols = [0xf0a24a, 0xd6574f, 0x7cb45e, 0xf5d76e];
  for (let i = 0; i < 3; i++) {
    const bx = -6.1 + i * 0.35;
    const bz = -5.95 + 0.03;
    heroItems.add(box(0.3, 0.075, 0.23, toon(0x2e3236), bx, FLOOR + 1.6, bz));
    for (let j = 0; j < 4; j++) {
      heroItems.add(box(0.11, 0.045, 0.09, toon(bentoCols[(i + j) % 4]), bx - 0.09 + (j % 2) * 0.11, FLOOR + 1.64, bz - 0.05 + Math.floor(j / 2) * 0.1));
    }
  }
  interior.add(heroItems);

  // OPEN sign inside the door
  const openTex = canvasTexture(512, 200, (c, w, h) => {
    c.fillStyle = '#102d25';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#63f0b0';
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#6ef5bd';
    c.textAlign = 'center';
    c.font = `900 118px ${JP_FONT}`;
    c.fillText('OPEN', w / 2, 138);
    c.font = `600 22px ${JP_FONT}`;
    c.fillStyle = 'rgba(110,245,189,0.7)';
    c.fillText('24 HOURS', w / 2, 176);
  });
  const openSign = plane(0.62, 0.24, new THREE.MeshBasicMaterial({ map: openTex }), 1.08, 2.62, -1.16);
  openSign.material.color.setScalar(1.15);
  const openGlow = glowSprite(0x6ef5bd, 1.2, 0.16);
  openGlow.position.set(1.08, 2.6, -1.1);
  interior.add(openSign, openGlow);
  pop(tl, openSign, { delay: 3.7, duration: 0.5, from: 0.2 });
  pop(tl, openGlow, { delay: 3.7, duration: 0.5, from: 0.02 });

  /* --- drink fridges along back wall --- */

  const fridgeGroup = new THREE.Group();
  fridgeGroup.name = 'fridges';
  const fridgeW = 5.4;
  const fridgeX = -5.05;
  const fridgeZ = Z0 + 0.155 + 0.38;
  const fridgeBody = box(fridgeW, 2.32, 0.74, toon(0xdfe6e8), fridgeX, FLOOR + 1.16, fridgeZ);
  fridgeGroup.add(fridgeBody);
  const fridgeFace = plane(fridgeW - 0.06, 2.16, new THREE.MeshBasicMaterial({ map: fridgeTexture() }), fridgeX, FLOOR + 1.2, fridgeZ + 0.373);
  fridgeGroup.add(fridgeFace);
  // glass doors and frames
  const doorW = (fridgeW - 0.08) / 4;
  for (let i = 0; i < 4; i++) {
    const cx = fridgeX - fridgeW / 2 + 0.04 + doorW * (i + 0.5);
    const glass = plane(doorW - 0.08, 2.05, glassMat, cx, FLOOR + 1.19, fridgeZ + 0.39);
    glass.renderOrder = 3;
    fridgeGroup.add(glass);
    fridgeGroup.add(box(0.06, 2.2, 0.08, frameMat, cx - doorW / 2 + 0.03, FLOOR + 1.18, fridgeZ + 0.39));
    fridgeGroup.add(box(0.05, 2.2, 0.08, frameMat, cx + doorW / 2 - 0.03, FLOOR + 1.18, fridgeZ + 0.39));
    fridgeGroup.add(box(0.04, 0.55, 0.05, stainSteel, cx + doorW / 2 - 0.11, FLOOR + 1.1, fridgeZ + 0.43));
    fridgeGroup.add(box(doorW - 0.06, 0.06, 0.08, frameMat, cx, FLOOR + 2.19, fridgeZ + 0.39));
    fridgeGroup.add(box(doorW - 0.06, 0.08, 0.08, frameMat, cx, FLOOR + 0.2, fridgeZ + 0.39));
  }
  // header lightbox
  const drinkHead = plane(5.3, 0.32, new THREE.MeshBasicMaterial({ map: signPanelTexture('DRINKS', 'つめたい飲みもの', '#1d7b86', '#f4feff', '#8fe8ff') }), fridgeX, FLOOR + 2.38, fridgeZ + 0.39);
  fridgeGroup.add(drinkHead);
  const fridgeGlow = glowSprite(0xbce9ff, 4.6, 0);
  fridgeGlow.scale.set(5.2, 2.4, 1);
  fridgeGlow.position.set(fridgeX, FLOOR + 1.3, fridgeZ + 0.7);
  fridgeGroup.add(fridgeGlow);
  interior.add(fridgeGroup);

  // second cooler on left wall
  const fridge2 = new THREE.Group();
  fridge2.position.set(X0 + 0.45, FLOOR, -6.9);
  const f2b = box(0.72, 2.1, 2.0, toon(0xdfe6e8), 0, 1.05, 0);
  fridge2.add(f2b);
  const face2 = plane(1.9, 1.94, new THREE.MeshBasicMaterial({ map: fridgeTexture() }), 0.365, 1.08, 0);
  face2.rotation.y = Math.PI / 2;
  fridge2.add(face2);
  for (let i = 0; i < 2; i++) {
    const zz = -0.48 + i * 0.96;
    const g2 = plane(0.88, 1.86, glassMat, 0.38, 1.08, zz);
    g2.rotation.y = Math.PI / 2;
    g2.renderOrder = 3;
    fridge2.add(g2);
    fridge2.add(box(0.06, 1.94, 0.06, frameMat, 0.39, 1.08, zz - 0.45));
    fridge2.add(box(0.06, 1.94, 0.06, frameMat, 0.39, 1.08, zz + 0.45));
    fridge2.add(box(0.04, 0.5, 0.04, stainSteel, 0.43, 1.02, zz + 0.38));
  }
  fridge2.add(box(0.08, 0.22, 1.96, basic(0xf8fbff), 0.4, 2.12, 0));
  interior.add(fridge2);

  /* --- checkout counter --- */

  const counterGroup = new THREE.Group();
  counterGroup.name = 'counter';
  counterGroup.position.set(0, FLOOR, 0);
  const cx0 = 0.45;
  const cz = -7.9;
  const counterW = 3.5;
  counterGroup.add(box(counterW, 0.15, 0.72, counterMat, cx0, 0.08, cz));
  counterGroup.add(box(counterW, 0.92, 0.7, counterMat, cx0, 0.6, cz));
  counterGroup.add(box(counterW + 0.12, 0.08, 0.82, counterTopMat, cx0, 1.1, cz));
  // front accent band + star motif
  counterGroup.add(box(counterW - 0.1, 0.09, 0.02, accentTeal, cx0, 0.82, cz + 0.36));
  const countStar = plane(0.5, 0.5, new THREE.MeshBasicMaterial({
    map: doorStickerTexture(), transparent: true, depthWrite: false,
  }), cx0, 0.52, cz + 0.365);
  countStar.renderOrder = 3;
  counterGroup.add(countStar);

  // register
  const reg = box(0.46, 0.3, 0.36, darkFrame, 1.35, 1.32, -8.0);
  counterGroup.add(reg);
  const regScreen = plane(0.3, 0.2, basic(0x74d8ff), 1.35, 1.4, -7.815);
  counterGroup.add(regScreen);
  counterGroup.add(box(0.12, 0.04, 0.3, darkFrame, 1.35, 1.19, -7.96));
  // card terminal
  counterGroup.add(box(0.12, 0.16, 0.1, toon(0x2e3a46), 1.8, 1.22, -7.76));
  counterGroup.add(box(0.09, 0.07, 0.015, basic(0x7fe1c0), 1.8, 1.25, -7.705));

  // hot warmer
  const warmerBody = box(1.0, 0.44, 0.52, darkFrame, 0.42, 1.35, -7.82);
  counterGroup.add(warmerBody);
  const warmerGlass = plane(0.9, 0.34, glassMat, 0.42, 1.35, -7.555);
  warmerGlass.renderOrder = 4;
  counterGroup.add(warmerGlass);
  const warmerInner = plane(0.88, 0.32, basic(0xffc477), 0.42, 1.35, -7.565);
  counterGroup.add(warmerInner);
  for (let i = 0; i < 6; i++) {
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), toon(i % 2 ? 0xd78a3d : 0xc4742f));
    food.scale.y = 0.72;
    food.position.set(0.12 + (i % 3) * 0.28, 1.29 + Math.floor(i / 3) * 0.14, -7.68);
    counterGroup.add(food);
  }
  const hotSign = plane(0.8, 0.4, new THREE.MeshBasicMaterial({ map: hotSignTexture() }), 0.42, 1.83, -7.56);
  counterGroup.add(hotSign);
  counterGroup.add(box(0.84, 0.03, 0.03, darkFrame, 0.42, 1.62, -7.56));

  // oden pot
  const odenBody = box(0.6, 0.24, 0.42, stainSteel, -0.55, 1.26, -7.82);
  counterGroup.add(odenBody);
  const broth = plane(0.52, 0.34, basic(0xb9772d), -0.55, 1.38, -7.82);
  broth.rotation.x = -Math.PI / 2;
  counterGroup.add(broth);
  for (let i = 0; i < 3; i++) {
    counterGroup.add(box(0.015, 0.03, 0.36, stainSteel, -0.7 + i * 0.15, 1.39, -7.82));
    for (let j = 0; j < 2; j++) {
      const skewer = box(0.012, 0.012, 0.2, toon(0xd6b47c), -0.67 + i * 0.15, 1.42, -7.8 + (j - 0.5) * 0.14);
      skewer.rotation.x = 0.4;
      counterGroup.add(skewer);
    }
  }

  // coffee machine
  const coffee = box(0.4, 0.72, 0.4, toon(0x2b333d), -1.15, 1.53, -7.9);
  counterGroup.add(coffee);
  const coffeeScreen = plane(0.24, 0.15, basic(0xffe1a6), -1.15, 1.7, -7.695);
  counterGroup.add(coffeeScreen);
  counterGroup.add(box(0.34, 0.15, 0.4, toon(0xb9c1c9), -1.15, 1.2, -7.9));
  for (let i = 0; i < 3; i++) {
    counterGroup.add(box(0.05, 0.07, 0.05, toon(0xf7eedc), -1.24 + i * 0.09, 1.28, -7.72));
  }

  // warm light in the hot case (emissive feel via sprite)
  const warmGlow = glowSprite(0xffc37b, 1.3, 0.28);
  warmGlow.scale.set(1.6, 0.9, 1);
  warmGlow.position.set(0.42, 1.42, -7.5);
  counterGroup.add(warmGlow);

  // back counter + cigarette wall
  const backCab = box(3.6, 0.9, 0.6, counterMat, 0.45, 0.45, -9.0);
  counterGroup.add(backCab);
  counterGroup.add(box(3.7, 0.07, 0.66, counterTopMat, 0.45, 0.93, -9.0));
  const cig = plane(3.5, 1.32, new THREE.MeshBasicMaterial({ map: cigaretteTexture() }), 0.45, 2.12, Z0 + 0.28);
  counterGroup.add(cig);
  counterGroup.add(box(3.62, 0.06, 0.1, darkFrame, 0.45, 2.8, Z0 + 0.3));
  counterGroup.add(box(0.05, 1.34, 0.1, darkFrame, -1.31, 2.12, Z0 + 0.3));
  counterGroup.add(box(0.05, 1.34, 0.1, darkFrame, 2.2, 2.12, Z0 + 0.3));
  // coffee cups / microwave on back counter
  for (let i = 0; i < 5; i++) {
    const cup = cylinder(0.05, 0.045, 0.1, toon(0xf7f0df), 8);
    cup.position.set(-0.3 + i * 0.14, 0.99, -8.95);
    counterGroup.add(cup);
  }
  counterGroup.add(box(0.56, 0.33, 0.4, toon(0xb9c1c9), 1.6, 1.13, -9.0));

  // hanging menu boards above counter
  const menu1 = plane(1.45, 0.52, new THREE.MeshBasicMaterial({ map: signPanelTexture('HOT SNACK', 'あげたて からあげ', '#8f3429', '#fff3dc', '#ffd06e') }), 0.1, 2.64, -7.2);
  counterGroup.add(menu1);
  const menu2 = plane(1.15, 0.44, new THREE.MeshBasicMaterial({ map: signPanelTexture('COFFEE', '100円', '#2f4e46', '#fff3dc', '#8fe0c8') }), 1.62, 2.62, -7.2);
  counterGroup.add(menu2);
  for (const [x, y] of [[-0.6, 2.9], [0.8, 2.9], [1.05, 2.85], [2.2, 2.85]]) {
    counterGroup.add(box(0.012, 0.28, 0.012, darkFrame, x, y, -7.2));
  }

  interior.add(counterGroup);

  // right-side interior campaign boards
  const rightBanner = plane(1.5, 0.62, new THREE.MeshBasicMaterial({
    map: signPanelTexture('HOT COFFEE', 'ホット 100円', '#3b2a26', '#fff1d8', '#ffca80'),
  }), 1.35, 2.55, -1.9);
  rightBanner.rotation.y = 0;
  interior.add(rightBanner);
  const rightPoster = plane(0.82, 0.6, new THREE.MeshBasicMaterial({
    map: posterTexture('new'),
  }), 1.62, 1.55, -4.42);
  rightPoster.rotation.y = -0.2;
  interior.add(rightPoster);

  // steam above oden
  const steamSprites = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: null,
      color: 0xfff3d8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    s.position.set(-0.55 + (i - 1) * 0.13, 1.6, -7.8);
    s.scale.set(0.3, 0.3, 1);
    counterGroup.add(s);
    steamSprites.push(s);
  }

  /* --- back wall promo posters --- */

  const posterMats = ['new', 'karaage'].map((k) => new THREE.MeshBasicMaterial({ map: posterTexture(k) }));
  const promoA = plane(1.05, 1.55, posterMats[0], -3.0, 2.32, Z0 + 0.3);
  const promoB = plane(1.0, 1.48, posterMats[1], -1.9, 2.28, Z0 + 0.3);
  interior.add(promoA, promoB);
  const promoBarA = box(1.16, 0.05, 0.06, darkFrame, -3.0, 3.11, Z0 + 0.32);
  const promoBarB = box(1.1, 0.05, 0.06, darkFrame, -1.9, 3.06, Z0 + 0.32);
  interior.add(promoBarA, promoBarB);

  // aisle hanging signs
  const hangSigns = [
    { t: 'おにぎり・お弁当', s: 'RICE & LUNCH', x: -6.0, z: -2.9, c: '#20676a' },
    { t: 'お菓子・スイーツ', s: 'SWEETS', x: -3.4, z: -4.95, c: '#8f4f6a' },
    { t: '飲み物・お酒', s: 'DRINKS', x: -0.9, z: -6.9, c: '#2e557f' },
  ];
  const hg = new THREE.Group();
  for (const hs of hangSigns) {
    const mat = new THREE.MeshBasicMaterial({ map: signPanelTexture(hs.t, hs.s, hs.c, '#fdf4e0', '#ffd06e') });
    const p = plane(1.55, 0.52, mat, hs.x, 2.63, hs.z);
    hg.add(p);
    hg.add(box(1.6, 0.03, 0.04, darkFrame, hs.x, 2.9, hs.z));
    hg.add(box(0.012, 0.26, 0.012, darkFrame, hs.x - 0.7, 2.89, hs.z));
    hg.add(box(0.012, 0.26, 0.012, darkFrame, hs.x + 0.7, 2.89, hs.z));
  }
  interior.add(hg);

  // baskets, wet floor sign, ATM/copier
  const basketGroup = new THREE.Group();
  const basketMat = toon(0xdfe8ef);
  for (let i = 0; i < 3; i++) {
    const b = box(0.42, 0.2, 0.32, basketMat, 0.78, FLOOR + 0.12 + i * 0.16, -1.95);
    basketGroup.add(b);
    basketGroup.add(box(0.44, 0.03, 0.34, toon(0x4a6d86), 0.78, FLOOR + 0.23 + i * 0.16, -1.95));
  }
  const wet = new THREE.Group();
  wet.position.set(1.75, FLOOR, -2.35);
  const wetA = box(0.3, 0.62, 0.04, toon(0xf2c93f), 0, 0.31, 0);
  wetA.rotation.z = 0.18;
  const wetB = wetA.clone();
  wetB.rotation.z = -0.18;
  wet.add(wetA, wetB);
  wet.add(box(0.3, 0.03, 0.05, toon(0x262a2f), 0, 0.62, 0));
  basketGroup.add(wet);
  interior.add(basketGroup);

  const atm = new THREE.Group();
  atm.name = 'atm';
  atm.position.set(1.6, FLOOR, -3.15);
  atm.add(box(0.9, 1.9, 0.52, toon(0x1f4f5c), 0, 0.95, 0));
  atm.add(box(0.92, 0.34, 0.54, toon(0x12363f), 0, 1.93, 0));
  atm.add(plane(0.78, 0.2, new THREE.MeshBasicMaterial({
    map: smallLabelTexture('ATM', '24 HOURS ・ 手数料無料', '#f7edd8', '#1c7e77'),
  }), 0, 1.95, 0.275));
  atm.add(box(0.76, 0.55, 0.06, toon(0x0d222a), 0, 1.42, 0.27));
  atm.add(plane(0.62, 0.34, basic(0x72d6f0), 0, 1.45, 0.305));
  atm.add(box(0.74, 0.3, 0.06, toon(0x35545c), 0, 0.95, 0.27));
  atm.add(plane(0.58, 0.18, basic(0xeaf4f5), 0, 1.07, 0.305));
  atm.add(box(0.64, 0.22, 0.06, toon(0x24434b), 0, 0.64, 0.27));
  atm.add(box(0.96, 0.05, 0.6, toon(0x8fa3a7), 0, 0.02, 0));
  interior.add(atm);

  const copier = box(0.72, 1.1, 0.55, toon(0xdfe4e7), 1.95, FLOOR + 0.55, -5.1);
  copier.name = 'copier';
  interior.add(copier);
  const copierTop = box(0.5, 0.1, 0.3, toon(0x3b4651), 1.95, FLOOR + 1.13, -5.1);
  const copierScreen = plane(0.3, 0.16, basic(0x83d4c6), 1.95, FLOOR + 0.85, -4.82);
  interior.add(copierTop, copierScreen);

  // staff door on left wall
  const staffDoor = box(0.06, 1.95, 0.85, toon(0xdce2e5), X0 + 0.16, FLOOR + 0.99, -8.4);
  interior.add(staffDoor);
  const staffLabel = plane(0.6, 0.3, new THREE.MeshBasicMaterial({ map: smallLabelTexture('STAFF ONLY', '関係者以外立入禁止', '#d8dde0', '#4e5a66') }), X0 + 0.2, FLOOR + 1.68, -8.4);
  staffLabel.rotation.y = Math.PI / 2;
  interior.add(staffLabel);

  // wall clock
  const clock = new THREE.Group();
  clock.position.set(X0 + 0.18, 2.55, -2.7);
  const clockFace = plane(0.42, 0.42, basic(0xfaf6e8), 0, 0, 0);
  clockFace.rotation.y = Math.PI / 2;
  clock.add(clockFace);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 24), toon(0x37414d));
  ring.rotation.y = Math.PI / 2;
  ring.position.x = 0.01;
  clock.add(ring);
  const handA = box(0.012, 0.15, 0.012, toon(0x2b333c), 0.03, 0.06, 0);
  const handB = box(0.012, 0.11, 0.012, toon(0x2b333c), 0.03, -0.02, 0.045);
  handA.rotation.x = 0.3;
  clock.add(handA, handB);
  interior.add(clock);

  /* ---------------------------- canopy ----------------------------- */

  const canopy = new THREE.Group();
  canopy.position.set(0, 0, 0);
  const canopySlab = box(3.3, 0.13, 1.95, toon(0x2b3541), 1.13, 3.14, 0.01);
  canopySlab.castShadow = true;
  canopy.add(canopySlab);
  const canopyEdge = box(3.36, 0.08, 0.08, toon(0xe7dcc4), 1.13, 3.1, 0.95);
  canopy.add(canopyEdge);
  const canopyLed = box(3.2, 0.025, 0.035, basic(0x8bf0e2), 1.13, 3.16, 0.96);
  canopy.add(canopyLed);
  const warmLip = box(3.1, 0.045, 0.025, basic(0xffe1ad), 1.13, 3.075, 0.985);
  canopy.add(warmLip);
  const underLight = box(2.9, 0.035, 0.075, basic(0xffe6b6), 1.13, 3.065, 0.55);
  canopy.add(underLight);
  const underEdge = box(3.1, 0.03, 0.04, basic(0xffd99a), 1.13, 3.05, 0.92);
  canopy.add(underEdge);
  // support rods
  canopy.add(tubeBetween([-0.48, 3.12, 0.9], [-0.42, 3.7, -0.95], 0.015, stainSteel));
  canopy.add(tubeBetween([2.73, 3.12, 0.9], [2.3, 3.7, -0.95], 0.015, stainSteel));
  addOutline(canopySlab, 0.012);
  root.add(canopy);

  // small warm glows under canopy
  const canopyGlow = glowSprite(0xffd08a, 2.2, 0.45);
  canopyGlow.scale.set(2.6, 1.1, 1);
  canopyGlow.position.set(1.13, 3.0, 0.45);
  canopy.add(canopyGlow);
  const soffitTex = canvasTexture(512, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,238,205,0.95)');
    g.addColorStop(0.55, 'rgba(255,228,180,0.55)');
    g.addColorStop(1, 'rgba(255,228,180,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const soffit = plane(2.85, 1.6, new THREE.MeshBasicMaterial({
    map: soffitTex, transparent: true, opacity: 0.58, depthWrite: false,
  }), 1.13, 3.04, 0.48);
  soffit.rotation.x = Math.PI / 2;
  canopy.add(soffit);
  for (const sx of [0.25, 2.0]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), basic(0xfff1d0));
    dl.position.set(sx, 3.048, 0.45);
    dl.rotation.x = Math.PI / 2;
    canopy.add(dl);
    const gl = glowSprite(0xffe1aa, 0.6, 0.28);
    gl.position.set(sx, 3.02, 0.45);
    canopy.add(gl);
  }

  /* ------------------------ exterior details ----------------------- */

  const details = new THREE.Group();
  root.add(details);

  // roof AC + vents
  const roofGear = new THREE.Group();
  const ac1 = box(1.15, 0.62, 0.7, toon(0x8b949f), -5.6, WALL_TOP + 0.52, -7.7);
  const ac2 = box(0.95, 0.55, 0.62, toon(0x818a95), -6.9, WALL_TOP + 0.48, -8.7);
  roofGear.add(ac1, ac2);
  for (const [x, z, w] of [[-5.6, -7.7, 1.15], [-6.9, -8.7, 0.95]]) {
    roofGear.add(box(w - 0.1, 0.03, 0.03, toon(0x68717c), x, WALL_TOP + 0.62, z + 0.36));
    const fan = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 5, 18), toon(0x4a525c));
    fan.position.set(x, WALL_TOP + 0.55, z + 0.352);
    roofGear.add(fan);
    for (let i = 0; i < 4; i++) {
      const blade = box(0.06, 0.28, 0.01, toon(0x7e8790), x, WALL_TOP + 0.55, z + 0.36);
      blade.rotation.z = (i * Math.PI) / 4;
      roofGear.add(blade);
    }
  }
  const vent = cylinder(0.09, 0.09, 1.2, toon(0x8f99a3), 8);
  vent.position.set(1.0, WALL_TOP + 0.65, -8.7);
  roofGear.add(vent);
  const ventCap = cylinder(0.16, 0.11, 0.12, toon(0x6d7681), 8);
  ventCap.position.set(1.0, WALL_TOP + 1.26, -8.7);
  roofGear.add(ventCap);
  roofGear.add(box(0.05, 1.0, 0.05, toon(0x6d7681), 1.0, WALL_TOP + 1.6, -8.7));
  // roof panel seams + skylight
  for (let i = 0; i < 5; i++) {
    roofGear.add(box(10.2, 0.012, 0.018, toon(0x3a414c), -2.9, WALL_TOP + 0.13, -8.9 + i * 1.5));
  }
  for (let i = 0; i < 3; i++) {
    roofGear.add(box(0.018, 0.012, 7.8, toon(0x3a414c), -7.1 + i * 2.6, WALL_TOP + 0.13, -5.7));
  }
  const skylight = box(1.5, 0.05, 0.95, basic(0xbfe2ec), -3.7, WALL_TOP + 0.18, -5.0);
  roofGear.add(skylight);
  roofGear.add(box(1.6, 0.08, 1.05, toon(0x4b535e), -3.7, WALL_TOP + 0.16, -5.0));
  // roof hatch
  roofGear.add(box(0.9, 0.12, 0.7, toon(0x6d7781), 0.9, WALL_TOP + 0.2, -3.8));
  // roof ladder stub + rails
  for (let i = 0; i < 6; i++) {
    roofGear.add(box(0.04, 0.03, 0.55, toon(0x626b75), -1.9, WALL_TOP + 0.35 + i * 0.18, -9.25));
  }
  roofGear.add(box(0.04, 1.1, 0.04, toon(0x626b75), -1.9, WALL_TOP + 0.8, -9.5));
  roofGear.add(box(0.04, 1.1, 0.04, toon(0x626b75), -1.9, WALL_TOP + 0.8, -9.0));
  roofGear.add(box(3.4, 0.04, 0.04, toon(0x626b75), 0.1, WALL_TOP + 1.35, -9.3));
  details.add(roofGear);

  // exterior wall details: downspout, meter boxes, vents, camera
  const down = cylinder(0.05, 0.05, 3.4, toon(0x8b939d), 8);
  down.position.set(X1 + 0.13, 1.85, Z0 + 0.15);
  details.add(down);
  details.add(box(0.16, 0.22, 0.16, toon(0x6e7882), X1 + 0.13, 3.58, Z0 + 0.15));
  // vents on right wall
  for (let i = 0; i < 3; i++) {
    const v = box(0.04, 0.5, 0.7, toon(0x96a0a9), X1 + 0.12, 1.2 + i * 0.7, -8.5);
    details.add(v);
    for (let j = 0; j < 6; j++) {
      details.add(box(0.045, 0.02, 0.58, toon(0x58616a), X1 + 0.14, 1.04 + i * 0.7 + j * 0.08, -8.5));
    }
  }
  // service door
  const svc = box(0.05, 1.95, 0.82, toon(0x9aa2ab), X1 + 0.11, 1.14, -8.4);
  details.add(svc);
  details.add(box(0.06, 0.24, 0.84, toon(0xcfd5da), X1 + 0.13, 2.2, -8.4));
  const svcLamp = box(0.1, 0.06, 0.24, basic(0xffe0a0), X1 + 0.18, 2.42, -8.4);
  details.add(svcLamp);
  const svcGlow = glowSprite(0xffcf8a, 1.0, 0.25);
  svcGlow.position.set(X1 + 0.25, 2.42, -8.4);
  details.add(svcGlow);
  // security camera
  const cam = new THREE.Group();
  cam.position.set(X1 - 0.1, 3.28, Z1 - 0.2);
  cam.add(box(0.07, 0.07, 0.14, darkFrame, 0, 0, -0.07));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x1b2028));
  dome.rotation.x = Math.PI;
  dome.position.y = -0.03;
  cam.add(dome);
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), basic(0xff584d));
  camLed.position.set(0.03, 0.0, 0.02);
  cam.add(camLed);
  details.add(cam);

  // left alley side: pipes + AC
  const pipe = cylinder(0.045, 0.045, 3.1, toon(0x8c949c), 8);
  pipe.position.set(X0 - 0.16, 1.7, -2.4);
  details.add(pipe);
  const pipe2 = cylinder(0.035, 0.035, 2.5, toon(0x767e86), 8);
  pipe2.position.set(X0 - 0.19, 1.5, -3.0);
  details.add(pipe2);
  for (let i = 0; i < 4; i++) {
    details.add(box(0.3, 0.04, 0.06, toon(0x59616a), X0 - 0.18, 0.9 + i * 0.7, -2.4));
  }
  const acOut = box(0.32, 0.62, 0.85, toon(0xd3d8dc), X0 - 0.3, 0.95, -5.0);
  details.add(acOut);
  const acFan = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 5, 16), toon(0x525a63));
  acFan.rotation.y = -Math.PI / 2;
  acFan.position.set(X0 - 0.47, 0.98, -5.0);
  details.add(acFan);
  for (let i = 0; i < 4; i++) {
    const blade = box(0.01, 0.26, 0.05, toon(0x79828b), X0 - 0.465, 0.98, -5.0);
    blade.rotation.x = (i * Math.PI) / 4;
    details.add(blade);
  }
  // back door, pipes and vent
  const backDoor = box(0.95, 1.95, 0.06, toon(0x7c8790), -1.4, 1.15, Z0 - 0.15);
  details.add(backDoor);
  details.add(box(1.05, 0.08, 0.12, toon(0x4c555e), -1.4, 2.15, Z0 - 0.16));
  details.add(plane(0.6, 0.18, new THREE.MeshBasicMaterial({
    map: (() => {
      return canvasTexture(512, 150, (c, w, h) => {
        c.fillStyle = '#e8edf0';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#33444f';
        c.textAlign = 'center';
        c.font = `700 52px ${JP_FONT}`;
        c.fillText('STAFF ONLY', w / 2, 72);
        c.font = `500 24px ${JP_FONT}`;
        c.fillText('関係者以外立入禁止', w / 2, 116);
      });
    })(),
  }), -1.4, 1.55, Z0 - 0.185));
  const backLamp = box(0.14, 0.08, 0.1, basic(0xffdfa0), -1.4, 2.35, Z0 - 0.22);
  details.add(backLamp);
  const backLampGlow = glowSprite(0xffcf8a, 1.1, 0.28);
  backLampGlow.position.set(-1.4, 2.3, Z0 - 0.3);
  details.add(backLampGlow);
  const backPipe = cylinder(0.04, 0.04, 2.8, toon(0x8b939c), 8);
  backPipe.position.set(-1.5, 1.55, Z0 - 0.16);
  details.add(backPipe);
  const backPipe2 = cylinder(0.05, 0.05, 3.2, toon(0x7c848d), 8);
  backPipe2.position.set(1.7, 1.75, Z0 - 0.18);
  details.add(backPipe2);
  details.add(box(0.3, 0.2, 0.06, toon(0x777f88), 0.8, 2.25, Z0 - 0.15));
  const backAC = box(0.9, 0.58, 0.34, toon(0x9aa3ab), 0.35, 0.55, Z0 - 0.3);
  details.add(backAC);
  const backFan = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 5, 16), toon(0x59626b));
  backFan.position.set(0.35, 0.58, Z0 - 0.48);
  details.add(backFan);
  for (let i = 0; i < 4; i++) {
    const bl = box(0.03, 0.26, 0.01, toon(0x77818a), 0.35, 0.58, Z0 - 0.477);
    bl.rotation.z = (i * Math.PI) / 4;
    details.add(bl);
  }
  details.add(box(0.7, 0.05, 0.04, toon(0x69737c), 0.35, 0.87, Z0 - 0.44));
  // service lamp for the back wall
  const backSign = plane(1.3, 0.38, new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 150, (c, w, h) => {
      c.fillStyle = '#f7eeda';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1d7e73';
      c.fillRect(0, 0, 12, h);
      c.fillStyle = '#173a4a';
      c.textAlign = 'center';
      c.font = `800 62px ${JP_FONT}`;
      c.fillText('HOSHI MART', w / 2 + 6, 92);
      c.fillStyle = '#1d7e73';
      c.font = `500 22px ${JP_FONT}`;
      c.fillText('STAFF ENTRANCE', w / 2 + 6, 126);
    }),
  }), 0.4, 2.75, Z0 - 0.2);
  backSign.rotation.y = Math.PI;
  details.add(backSign);

  // door mat
  const matG = plane(1.5, 0.85, new THREE.MeshBasicMaterial({
    map: matTexture(),
    transparent: false,
  }), 1.13, 0.162, -0.45);
  matG.rotation.x = -Math.PI / 2;
  details.add(matG);

  /* ---------------------------- lighting --------------------------- */

  const storeLights = [];
  const mkPoint = (color, intensity, distance, x, y, z, decay = 2) => {
    const l = new THREE.PointLight(color, intensity, distance, decay);
    l.position.set(x, y, z);
    scene.add(l);
    storeLights.push(l);
    return l;
  };
  const lightA = mkPoint(0xffdba6, 0, 9, -4.2, 2.8, -5.6);
  const lightB = mkPoint(0xffd79f, 0, 7.5, 0.4, 2.7, -3.2);
  const lightC = mkPoint(0xc7e6ff, 0, 6, -5.2, 2.0, -8.4);
  const lightD = mkPoint(0xffc67c, 0, 5.0, 1.13, 2.85, 0.2);

  // glow surface under the canopy
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.2),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: 0xffd8a0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(1.1, 0.157, 1.4);
  root.add(spill);

  // pendant lamp over the counter
  const pendant = new THREE.Group();
  pendingSetup(pendant);
  function pendingSetup(g) {
    g.position.set(0.45, 2.55, -7.35);
    g.add(box(0.9, 0.05, 0.34, toon(0x27333b), 0, 0.03, 0));
    g.add(box(0.78, 0.03, 0.24, basic(0xffe2ad), 0, 0.0, 0));
    g.add(box(0.02, 0.48, 0.02, darkFrame, -0.32, 0.28, 0));
    g.add(box(0.02, 0.48, 0.02, darkFrame, 0.32, 0.28, 0));
    const gl = glowSprite(0xffd89a, 1.35, 0.28);
    gl.position.set(0, -0.18, 0);
    g.add(gl);
    g.userData.glow = gl;
  }
  interior.add(pendant);

  // freestanding promotion banner near the glass
  const promoBanner = new THREE.Group();
  promoBanner.position.set(-1.5, FLOOR, -2.35);
  promoBanner.add(box(0.06, 1.5, 0.06, darkFrame, 0, 0.75, 0));
  promoBanner.add(box(0.7, 1.1, 0.03, toon(0x3a3f45), 0, 1.15, 0));
  const promoFace = plane(0.62, 1.0, new THREE.MeshBasicMaterial({ map: posterTexture('new') }), 0, 1.15, 0.02);
  promoBanner.add(promoFace);
  interior.add(promoBanner);

  // chilled sweets case by the entrance
  const sweets = new THREE.Group();
  sweets.position.set(-0.8, FLOOR, -2.0);
  sweets.add(box(0.94, 0.72, 0.56, toon(0xece5d4), 0, 0.36, 0));
  sweets.add(box(0.98, 0.06, 0.6, toon(0xced6d4), 0, 0.74, 0));
  // back / sides of the display well
  sweets.add(box(0.88, 0.42, 0.05, toon(0xd7eef2), 0, 1.0, -0.25));
  sweets.add(box(0.05, 0.42, 0.5, toon(0xe8f5f7), -0.43, 1.0, 0));
  sweets.add(box(0.05, 0.42, 0.5, toon(0xe8f5f7), 0.43, 1.0, 0));
  sweets.add(box(0.88, 0.04, 0.5, toon(0xf7fafa), 0, 0.8, 0));
  // colorful pastries
  for (let i = 0; i < 9; i++) {
    const col = [0xffb7c8, 0xffe09a, 0xc7a0ff, 0x9fe0c0, 0xffc18f][i % 5];
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.07, 8), toon(col));
    cake.position.set(-0.31 + (i % 3) * 0.16, 0.855, -0.14 + Math.floor(i / 3) * 0.14);
    sweets.add(cake);
    const cream = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), toon(0xfff7ea));
    cream.position.set(cake.position.x, 0.9, cake.position.z);
    sweets.add(cream);
  }
  // glass top and front
  const sweetsGlassTop = plane(0.86, 0.48, glassMat, 0, 1.2, -0.02);
  sweetsGlassTop.rotation.x = -Math.PI / 2;
  sweetsGlassTop.renderOrder = 3;
  sweets.add(sweetsGlassTop);
  const sweetsGlassFront = plane(0.86, 0.4, glassMat, 0, 1.0, 0.265);
  sweetsGlassFront.renderOrder = 3;
  sweets.add(sweetsGlassFront);
  sweets.add(box(0.9, 0.04, 0.03, basic(0xffe0b0), 0, 1.18, 0.27));
  sweets.add(box(0.94, 0.05, 0.04, accentTeal, 0, 0.74, 0.292));
  const sweetGlow = glowSprite(0xffe4b4, 1.2, 0.2);
  sweetGlow.position.set(0, 1.0, 0.1);
  sweets.add(sweetGlow);
  function sweetsLabel() {
    return canvasTexture(512, 96, (c, w, h) => {
      c.fillStyle = '#1f6f6a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff5e2';
      c.font = `800 48px ${JP_FONT}`;
      c.textAlign = 'center';
      c.fillText('SWEETS ・ スイーツ', w / 2, 62);
    });
  }
  const sweetSign = plane(0.74, 0.14, new THREE.MeshBasicMaterial({ map: sweetsLabel() }), 0, 0.73, 0.293);
  sweets.add(sweetSign);
  interior.add(sweets);

  /* --------------------------- animation --------------------------- */

  // floor and shell
  rise(tl, floorGroup, { delay: 1.5, duration: 0.9, from: -1.2 });
  rise(tl, backWall, { delay: 1.65, duration: 1.0, from: -2.6 });
  rise(tl, innerBack, { delay: 1.68, duration: 1.0, from: -2.6 });
  rise(tl, leftWall, { delay: 1.76, duration: 1.0, from: -2.6 });
  rise(tl, innerLeft, { delay: 1.78, duration: 1.0, from: -2.6 });
  rise(tl, rightSolid, { delay: 1.84, duration: 1.0, from: -2.6 });
  [frontHeader, frontHeaderTrim, frontSill, rightHeader, rightHeaderTrim, rightSill, cornerPost, skirtFront, skirtLeft, skirtBack, skirtRight].forEach((m, i) => {
    rise(tl, m, { delay: 1.9 + i * 0.03, duration: 0.85, from: -2.6 });
  });
  rise(tl, roof, { delay: 2.25, duration: 0.9, from: -1.8 });
  rise(tl, ceiling, { delay: 2.5, duration: 0.7, from: -1.2 });
  [p1, p2, p3, bandTop, sideTop].forEach((m, i) => pop(tl, m, { delay: 2.7 + i * 0.05, duration: 0.5, from: 0.2 }));

  // signage
  rise(tl, signGroup, { delay: 4.55, duration: 1.0, from: -2.0, ease: Ease.outBack });
  // sign power-on flicker
  const flick = makeFlicker(7);
  let signPower = 0;
  tl.add({
    delay: 4.9,
    duration: 0.9,
    onUpdate(t) { signPower = t; },
  });
  ctx.updaters.push((time, dt) => {
    if (signBurst > 0) signBurst = Math.max(0, signBurst - dt);
    const burst = signBurst > 0
      ? (Math.sin(time * 43) * Math.sin(time * 17 + 2.1) > -0.1 ? 1 : 0.14)
      : 1;
    const f = signPower > 0 ? flick(time, 1) : 0.05;
    const k = 1.16 * (0.15 + 0.85 * (signPower * f)) * burst;
    signMat.color.setScalar(k);
    sideSignMat.color.setScalar(k);
    signStrip.material.color.setScalar(1.5 * (0.2 + 0.8 * signPower * f) * burst);
  });

  // glass + doors
  rise(tl, glassGroup, { delay: 4.05, duration: 0.9, from: -1.7 });
  rise(tl, door, { delay: 4.2, duration: 0.8, from: -1.2 });
  rise(tl, canopy, { delay: 4.4, duration: 0.8, from: -1.1, ease: Ease.outBack });
  canopyGlow.material.opacity = 0;

  // interior
  rise(tl, strips, { delay: 2.65, duration: 0.7, from: -0.9 });
  rise(tl, magGroup, { delay: 2.85, duration: 0.8, from: -1.0, ease: Ease.outBack });
  rise(tl, shelfA.g, { delay: 2.85, duration: 0.9, from: -1.5 });
  rise(tl, shelfB.g, { delay: 3.0, duration: 0.9, from: -1.5 });
  pop(tl, shelfA.productRoot, { delay: 3.35, duration: 0.7, from: 0.2 });
  pop(tl, shelfB.productRoot, { delay: 3.5, duration: 0.7, from: 0.2 });
  rise(tl, fridgeGroup, { delay: 3.0, duration: 0.9, from: -1.6 });
  rise(tl, fridge2, { delay: 3.1, duration: 0.9, from: -1.4 });
  rise(tl, counterGroup, { delay: 3.25, duration: 0.9, from: -1.5 });
  rise(tl, hg, { delay: 3.5, duration: 0.7, from: -0.8 });
  rise(tl, basketGroup, { delay: 3.65, duration: 0.6, from: -0.6, ease: Ease.outBack });
  rise(tl, atm, { delay: 3.7, duration: 0.7, from: -1.0, ease: Ease.outBack });
  rise(tl, copier, { delay: 3.75, duration: 0.6, from: -0.8 });
  [promoA, promoB].forEach((p, i) => pop(tl, p, { delay: 3.45 + i * 0.08, duration: 0.4, from: 0.2 }));
  pop(tl, promoBarA, { delay: 3.45, duration: 0.4, from: 0.2 });
  pop(tl, promoBarB, { delay: 3.53, duration: 0.4, from: 0.2 });
  pop(tl, copierTop, { delay: 3.75, duration: 0.4, from: 0.2 });
  pop(tl, copierScreen, { delay: 3.75, duration: 0.4, from: 0.2 });
  pop(tl, staffLabel, { delay: 3.5, duration: 0.4, from: 0.2 });
  rise(tl, staffDoor, { delay: 3.5, duration: 0.6, from: -0.9 });
  rise(tl, clock, { delay: 3.7, duration: 0.5, from: -0.5, ease: Ease.outBack });
  pop(tl, heroItems, { delay: 3.55, duration: 0.6, from: 0.1 });
  pop(tl, rightBanner, { delay: 3.5, duration: 0.5, from: 0.2 });
  pop(tl, rightPoster, { delay: 3.58, duration: 0.5, from: 0.2 });
  rise(tl, pendant, { delay: 3.55, duration: 0.6, from: -0.6, ease: Ease.outBack });
  rise(tl, promoBanner, { delay: 3.6, duration: 0.7, from: -0.9, ease: Ease.outBack });
  rise(tl, sweets, { delay: 3.65, duration: 0.7, from: -0.9, ease: Ease.outBack });

  rise(tl, details, { delay: 4.9, duration: 0.9, from: -1.4 });
  rise(tl, roofGear, { delay: 5.0, duration: 0.8, from: -0.9 });
  pop(tl, matG, { delay: 5.25, duration: 0.5, from: 0.3 });

  // light power-on
  let lightsPower = 0;
  tl.add({
    delay: 3.35,
    duration: 0.9,
    onUpdate(t) {
      lightsPower = t;
      const flick2 = 0.7 + 0.3 * Math.sin(t * 70) * (1 - t);
      lightA.intensity = 13 * t * flick2;
      lightB.intensity = 9.5 * t * flick2;
      lightC.intensity = 8 * t;
      lightD.intensity = 7.5 * t;
      stripMat.color.setScalar(0.3 + 1.2 * t);
      fridgeGlow.material.opacity = 0.02 + 0.16 * t;
      spill.material.opacity = 0.06 * t;
      canopyGlow.material.opacity = 0.35 * t;
      pendant.userData.glow.material.opacity = 0.4 * t;
    },
  });

  // steam + warm pulse + subtle flicker
  const steamMat = steamTexture();
  steamSprites.forEach((s, i) => {
    s.material.map = steamMat;
    s.material.needsUpdate = true;
  });
  ctx.updaters.push((time, dt) => {
    for (let i = 0; i < steamSprites.length; i++) {
      const s = steamSprites[i];
      const phase = (time * 0.22 + i * 0.31) % 1;
      s.position.y = 1.52 + phase * 0.55;
      s.position.x = -0.55 + (i - 1) * 0.13 + Math.sin(time * 0.7 + i * 2.1) * 0.035;
      s.position.z = -7.8 + Math.cos(time * 0.5 + i) * 0.03;
      const scale = 0.22 + phase * 0.35;
      s.scale.set(scale, scale, 1);
      s.material.opacity = lightsPower * (1 - phase) * 0.2;
    }
    if (interiorBurst > 0) interiorBurst = Math.max(0, interiorBurst - dt);
    const bf = interiorBurst > 0
      ? (Math.sin(time * 39) * Math.sin(time * 22 + 1.4) > -0.2 ? 1 : 0.16)
      : 1;
    if (lightsPower > 0) {
      const shimmer = 0.985 + 0.015 * Math.sin(time * 27.0) * Math.sin(time * 11.3);
      lightA.intensity = 13 * lightsPower * shimmer * bf;
      lightB.intensity = 9.5 * lightsPower * shimmer * bf;
      if (interiorBurst > 0 || bf !== 1) {
        lightC.intensity = 8 * lightsPower * bf;
        stripMat.color.setScalar(1.5 * lightsPower * bf);
      } else {
        lightC.intensity = 8 * lightsPower;
        stripMat.color.setScalar(1.5 * lightsPower);
      }
    }
  });

  // automatic-door motion + warm spill
  ctx.updaters.push((time, dt) => {
    const speed = 4.6;
    doorState.open += (doorState.target - doorState.open) * (1 - Math.exp(-speed * dt));
    if (Math.abs(doorState.target - doorState.open) < 0.001) doorState.open = doorState.target;
    panelL.position.x = 0.61 - 0.85 * doorState.open;
    panelR.position.x = 1.61 + 0.85 * doorState.open;
    doorSpill.material.opacity = 0.152 * doorState.open;
  });

  // window reflection on the wet ground (additive)
  const reflText = windowReflectionTexture();
  const reflMat = new THREE.MeshBasicMaterial({
    map: reflText,
    color: 0xffd7a0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.2), reflMat);
  refl.rotation.x = -Math.PI / 2;
  refl.position.set(-2.9, 0.158, 1.75);
  refl.renderOrder = 1;
  root.add(refl);
  tl.add({
    delay: 7.0,
    duration: 2.0,
    onUpdate(t) { reflMat.opacity = 0.27 * t; },
  });

  return {
    root,
    lights: storeLights,
    glassMat,
    interior,
    shelves: [shelfA, shelfB],
  };
}
