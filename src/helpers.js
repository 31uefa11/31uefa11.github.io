import * as THREE from 'three';
import { QUALITY } from './quality.js';

/* ------------------------------------------------------------------ *
 *  Shared materials / small geometry helpers for the diorama.
 * ------------------------------------------------------------------ */

let _gradient = null;
export function toonGradient() {
  if (_gradient) return _gradient;
  // 4 soft steps — keeps the cel look readable in a dark scene.
  const data = new Uint8Array([74, 132, 196, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _gradient = tex;
  return tex;
}

export function toon(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    ...extra,
  });
}

export function basic(color, extra = {}) {
  return new THREE.MeshBasicMaterial({ color, ...extra });
}

const outlineMats = new Map();
function outlineMaterial(thickness) {
  if (outlineMats.has(thickness)) return outlineMats.get(thickness);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(0x11131f) },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        mv.xyz += n * uThickness;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });
  outlineMats.set(thickness, mat);
  return mat;
}

/** Inverted-hull screen-consistent ink line for a single mesh. */
export function addOutline(mesh, thickness = 0.02) {
  const outline = new THREE.Mesh(mesh.geometry, outlineMaterial(thickness));
  outline.name = 'ink';
  outline.userData.isOutline = true;
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.raycast = () => {};
  mesh.add(outline);
  return outline;
}

export function addOutlineDeep(root, thickness = 0.02, { skipNames = [] } = {}) {
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline) return;
    if (skipNames.some((n) => o.name === n || o.name.startsWith(n))) return;
    if (Array.isArray(o.material)) return;
    if (!o.material || o.material.transparent) return;
    if (o.material.isMeshBasicMaterial) return;
    if (o.geometry && o.geometry.type === 'PlaneGeometry') return;
    addOutline(o, thickness);
  });
}

/* ------------------------------------------------------------------ */

let _hitMaterial = null;
/** Fully invisible but raycastable hit volume for interactions. */
export function makeHitBox(w, h, d, x = 0, y = 0, z = 0) {
  if (!_hitMaterial) {
    _hitMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), _hitMaterial);
  m.position.set(x, y, z);
  m.name = 'hitbox';
  m.userData.isHit = true;
  m.renderOrder = -1;
  return m;
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

export function cylinder(rt, rb, h, material, segments = 12) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material);
}

export function plane(w, h, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  return m;
}

export function group(x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}

export function tubeBetween(a, b, radius, material, segments = 6, radial = 5) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geom = new THREE.CylinderGeometry(radius, radius, len, radial, 1);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function extrudeFlat(shape, depth, material, { bevel = 0 } = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

/** Irregular puddle / blob shape. */
export function blobShape(rx, rz, seed = 1, points = 14) {
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const shape = new THREE.Shape();
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wob = 0.72 + rnd() * 0.42;
    const x = Math.cos(a) * rx * wob;
    const z = Math.sin(a) * rz * wob;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();
  return shape;
}

export function blobFlat(rx, rz, seed, material) {
  const geo = new THREE.ShapeGeometry(blobShape(rx, rz, seed), 18);
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

/* ------------------------------------------------------------------ *
 *  Canvas helpers
 * ------------------------------------------------------------------ */

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasTexture(w, h, draw, opts = {}) {
  const scale = opts.scale ?? QUALITY.textureScale;
  const canvas = makeCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scale, scale);
  draw(ctx, w, h);
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  if (opts.linear) tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export const JP_FONT =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "PingFang SC", sans-serif';

/* ------------------------------------------------------------------ *
 *  Light helpers
 * ------------------------------------------------------------------ */

let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

export function glowSprite(color, size, opacity = 0.7) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  s.renderOrder = 5;
  return s;
}

export function setOpacityDeep(root, opacity) {
  root.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    if (o.userData.isOutline) {
      o.visible = opacity > 0.05;
      return;
    }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (!m.userData._baseOpacity && m.userData._baseOpacity !== 0) {
        m.userData._baseOpacity = m.opacity;
      }
      m.transparent = true;
      m.opacity = m.userData._baseOpacity * opacity;
      m.depthWrite = false;
    }
  });
}

export function shadowMesh(root, cast = true, receive = true) {
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline) return;
    o.castShadow = cast;
    o.receiveShadow = receive;
  });
}

export const rand = (() => {
  let s = 1337;
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return min + (s / 4294967296) * (max - min);
  };
})();

export function hashPick(arr, i) {
  return arr[Math.abs(i) % arr.length];
}
