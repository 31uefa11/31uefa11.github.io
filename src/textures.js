import * as THREE from 'three';
import { canvasTexture, JP_FONT, makeCanvas, roundRect } from './helpers.js';

/* ------------------------------------------------------------------ *
 *  All artwork is painted procedurally on canvases — no external files.
 * ------------------------------------------------------------------ */

const C = {
  navy: '#16384a',
  teal: '#1d8a7b',
  tealDeep: '#14635f',
  coral: '#ff7a6e',
  cream: '#fff6e2',
  warm: '#ffd98c',
  ink: '#23303c',
  lawson: '#0068b7',
  lawsonDeep: '#004f8c',
  lawsonLight: '#7fc0ee',
  ice: '#f4fbff',
};

/** Lawson-style milk-can mark, drawn on a 2D canvas. */
export function milkCan(ctx, cx, cy, s, fill = '#ffffff', line = '#5ba7dc') {
  const w = s * 0.72;
  const h = s * 0.78;
  const top = cy - h * 0.52;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = line;
  ctx.fillStyle = fill;
  ctx.lineWidth = Math.max(2, s * 0.05);
  // body: wide base tapering into the neck
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.4, top + h * 0.24);
  ctx.lineTo(cx + w * 0.4, top + h * 0.24);
  ctx.lineTo(cx + w * 0.5, top + h * 0.9);
  ctx.quadraticCurveTo(cx + w * 0.5, top + h, cx + w * 0.38, top + h);
  ctx.lineTo(cx - w * 0.38, top + h);
  ctx.quadraticCurveTo(cx - w * 0.5, top + h, cx - w * 0.5, top + h * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // neck + lid
  ctx.beginPath();
  ctx.rect(cx - w * 0.22, top + h * 0.1, w * 0.44, h * 0.15);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(cx - w * 0.3, top, w * 0.6, h * 0.12);
  ctx.fill();
  ctx.stroke();
  // handle
  ctx.beginPath();
  ctx.arc(cx, top + h * 0.06, w * 0.34, Math.PI, 0);
  ctx.stroke();
  // body band
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.47, top + h * 0.48);
  ctx.lineTo(cx + w * 0.47, top + h * 0.48);
  ctx.stroke();
  ctx.restore();
}

function star(ctx, cx, cy, outer, inner = outer * 0.3, points = 4) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function grain(ctx, w, h, amount = 0.05, seed = 5) {
  let s = seed * 9973;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const n = Math.floor(w * h * amount * 0.12);
  for (let i = 0; i < n; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const v = 255 * rnd();
    ctx.fillStyle = `rgba(${v},${v},${v},${0.018 + rnd() * 0.035})`;
    ctx.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/* ------------------------------- store sign ------------------------ */

let _sign, _signWide, _pylon;

export function fasciaWideTexture() {
  if (_signWide) return _signWide;
  _signWide = canvasTexture(2048, 220, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0d76c6');
    bg.addColorStop(0.55, '#0068b7');
    bg.addColorStop(1, '#004f8c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const gloss = ctx.createLinearGradient(0, 0, w, h);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.4, 'rgba(255,255,255,0.4)');
    gloss.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // milk-can mark
    milkCan(ctx, 126, 112, 132, '#ffffff', '#2f8ac9');

    // wordmark
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 128px ${JP_FONT}`;
    ctx.fillText('LAWSON', 286, 138);

    ctx.fillStyle = '#cfe8ff';
    ctx.font = `700 40px ${JP_FONT}`;
    ctx.fillText('ローソン', 292, 192);

    ctx.fillStyle = 'rgba(240,250,255,0.8)';
    ctx.font = `500 26px ${JP_FONT}`;
    ctx.fillText('マチのほっとステーション', 900, 190);

    // 24h badge
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1848, 104, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.lawson;
    ctx.textAlign = 'center';
    ctx.font = `900 50px ${JP_FONT}`;
    ctx.fillText('24H', 1848, 116);
    ctx.font = `700 15px ${JP_FONT}`;
    ctx.fillText('OPEN', 1848, 145);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 16, w, 8);
    ctx.fillStyle = C.lawsonLight;
    ctx.fillRect(0, h - 8, w, 8);
    grain(ctx, w, h, 0.05, 13);
  });
  return _signWide;
}

export function fasciaTexture() {
  if (_sign) return _sign;
  _sign = canvasTexture(2048, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0d76c6');
    bg.addColorStop(0.55, '#0068b7');
    bg.addColorStop(1, '#004f8c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // gloss sweep
    ctx.save();
    const gloss = ctx.createLinearGradient(0, 0, w, h);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.32, 'rgba(255,255,255,0.55)');
    gloss.addColorStop(0.46, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // left brand block
    ctx.fillStyle = '#004a86';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(342, 0);
    ctx.lineTo(300, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    milkCan(ctx, 152, 196, 150, '#ffffff', '#6fb4e6');
    ctx.font = `800 48px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('LAWSON', 152, 356);
    ctx.font = `500 20px ${JP_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('EST. 1975', 152, 396);

    // wordmark
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 176px ${JP_FONT}`;
    ctx.fillText('LAWSON', 400, 250);

    ctx.fillStyle = '#bfe4ff';
    ctx.font = `700 63px ${JP_FONT}`;
    ctx.fillText('ローソン', 408, 348);

    ctx.fillStyle = 'rgba(240,250,255,0.74)';
    ctx.font = `500 30px ${JP_FONT}`;
    ctx.fillText('マチのほっとステーション', 412, 410);

    // 24h badge
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1782, 226, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.lawson;
    ctx.textAlign = 'center';
    ctx.font = `900 74px ${JP_FONT}`;
    ctx.fillText('24H', 1782, 240);
    ctx.font = `700 22px ${JP_FONT}`;
    ctx.fillText('OPEN', 1782, 282);
    ctx.restore();

    // thin stripes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 40, w, 26);
    ctx.fillStyle = C.lawsonLight;
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = 'rgba(0,40,80,0.16)';
    ctx.fillRect(0, h - 46, w, 6);

    grain(ctx, w, h, 0.06, 11);
  });
  return _sign;
}

export function pylonTexture() {
  if (_pylon) return _pylon;
  _pylon = canvasTexture(512, 1536, (ctx, w, h) => {
    // dark illuminated cabinet
    ctx.fillStyle = '#062740';
    ctx.fillRect(0, 0, w, h);
    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, 'rgba(255,255,255,0.10)');
    edge.addColorStop(0.5, 'rgba(255,255,255,0)');
    edge.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9fc9e8';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // top: Lawson blue with white milk-can mark
    const g = ctx.createLinearGradient(0, 34, 0, 480);
    g.addColorStop(0, '#0b72c0');
    g.addColorStop(1, '#004a86');
    ctx.fillStyle = g;
    ctx.fillRect(34, 34, w - 68, 430);
    milkCan(ctx, 256, 160, 138, '#ffffff', '#3d94cf');
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 64px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('LAWSON', 256, 330);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = `600 26px ${JP_FONT}`;
    ctx.fillText('ローソン', 256, 382);

    // bright core panel
    ctx.fillStyle = '#f4fbff';
    ctx.fillRect(34, 482, w - 68, 356);
    ctx.fillStyle = '#004f8c';
    ctx.font = `800 96px ${JP_FONT}`;
    ctx.fillText('ローソン', 256, 630);
    ctx.fillStyle = C.lawson;
    ctx.font = `800 44px ${JP_FONT}`;
    ctx.fillText('L A W S O N', 256, 704);
    ctx.fillStyle = 'rgba(0,61,110,0.55)';
    ctx.font = `500 26px ${JP_FONT}`;
    ctx.fillText('星町一丁目店', 256, 762);
    ctx.fillStyle = C.lawson;
    ctx.fillRect(210, 790, 92, 5);

    // Lawson blue band
    ctx.fillStyle = C.lawson;
    ctx.fillRect(34, 848, w - 68, 238);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 82px ${JP_FONT}`;
    ctx.fillText('24 HOURS', 256, 952);
    ctx.font = `600 28px ${JP_FONT}`;
    ctx.fillText('OPEN EVERYDAY ・ 年中無休', 256, 1012);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = `500 22px ${JP_FONT}`;
    ctx.fillText('HOSHIMACHI 1-CHOME', 256, 1052);

    // services
    ctx.fillStyle = '#062740';
    ctx.fillRect(34, 1096, w - 68, 398);
    ctx.fillStyle = '#f4fbff';
    ctx.font = `700 44px ${JP_FONT}`;
    ctx.fillText('ATM ・ コピー', 256, 1210);
    ctx.fillText('宅配便', 256, 1300);
    ctx.font = `500 24px ${JP_FONT}`;
    ctx.fillStyle = 'rgba(244,251,255,0.62)';
    ctx.fillText('お弁当・おにぎり', 256, 1372);
    ctx.fillText('ホットスナック', 256, 1414);
    milkCan(ctx, 140, 1180, 44, '#ffffff', '#3d94cf');
    milkCan(ctx, 372, 1180, 44, '#ffffff', '#3d94cf');

    // cool glow behind the wordmark
    const halo = ctx.createRadialGradient(256, 610, 20, 256, 610, 290);
    halo.addColorStop(0, 'rgba(220,240,255,0.45)');
    halo.addColorStop(1, 'rgba(220,240,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(34, 470, w - 68, 380);

    grain(ctx, w, h, 0.04, 33);
  });
  return _pylon;
}

/* ------------------------------- vending --------------------------- */

const _vending = {};
export function vendingTexture(variant = 0) {
  if (_vending[variant]) return _vending[variant];
  const warm = variant === 1;
  _vending[variant] = canvasTexture(512, 1024, (ctx, w, h) => {
    // body
    ctx.fillStyle = warm ? '#f4eee2' : '#eef6f7';
    ctx.fillRect(0, 0, w, h);

    // header
    const head = ctx.createLinearGradient(0, 0, 0, 150);
    head.addColorStop(0, warm ? '#8d2c22' : '#167d84');
    head.addColorStop(1, warm ? '#611a16' : '#0c545d');
    ctx.fillStyle = head;
    ctx.fillRect(0, 0, w, 152);

    ctx.fillStyle = '#fff7e6';
    ctx.font = `900 46px ${JP_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(warm ? 'HOT & COLD' : 'つめたい DRINK', 34, 70);
    ctx.font = `700 26px ${JP_FONT}`;
    ctx.fillStyle = warm ? '#ffd7a8' : '#bff2f3';
    ctx.fillText(warm ? 'あたたかいコーヒー' : 'COLD BEVERAGES', 34, 112);
    ctx.textAlign = 'right';
    ctx.font = `900 28px ${JP_FONT}`;
    ctx.fillText(warm ? 'COFFEE' : 'ICE', 478, 76);

    // showcase background
    const caseBg = ctx.createLinearGradient(0, 150, 0, 730);
    caseBg.addColorStop(0, '#fbfdff');
    caseBg.addColorStop(0.6, '#e9f3f5');
    caseBg.addColorStop(1, '#dbe8ec');
    ctx.fillStyle = caseBg;
    ctx.fillRect(18, 166, 370, 574);

    const drinkColors = warm
      ? ['#b9793f', '#e8e1d2', '#6b3d2a', '#f3ede0', '#c98d4e', '#7d4a30', '#ecd0a0', '#914d2c', '#ddb27e', '#5d3424', '#f0e7d8', '#b56d3d']
      : ['#42a7e8', '#7ecf4f', '#f4a93c', '#e94b57', '#f5f3e8', '#8a5df0', '#ff7fb0', '#40d5c1', '#ffd23f', '#4d6ee8', '#e8672e', '#a9e5ff'];

    const drawCan = (x, y, cw, ch, color, i) => {
      ctx.save();
      ctx.fillStyle = 'rgba(20,40,50,0.12)';
      roundRect(ctx, x + 3, y + 5, cw, ch, 7);
      ctx.fill();
      const cg = ctx.createLinearGradient(x, y, x + cw, y);
      cg.addColorStop(0, shade(color, -0.22));
      cg.addColorStop(0.28, color);
      cg.addColorStop(0.55, shade(color, 0.3));
      cg.addColorStop(1, shade(color, -0.28));
      ctx.fillStyle = cg;
      roundRect(ctx, x, y, cw, ch, 7);
      ctx.fill();
      // cap
      ctx.fillStyle = warm ? '#c9b28f' : '#cdd8de';
      roundRect(ctx, x + 3, y - 3, cw - 6, 8, 3);
      ctx.fill();
      // label
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      roundRect(ctx, x + 4, y + ch * 0.36, cw - 8, ch * 0.28, 3);
      ctx.fill();
      ctx.fillStyle = shade(color, -0.5);
      ctx.font = `700 ${Math.max(7, cw * 0.2)}px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(warm ? 'COFFEE' : ['WATER', 'TEA', 'SODA', 'COLA', 'MILK', 'GRAPE', 'PEACH', 'TEA', 'LEMON', 'BLUE', 'ORANGE', 'LIME'][i % 12], x + cw / 2, y + ch * 0.55);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8);
      ctx.lineTo(x + 6, y + ch - 10);
      ctx.stroke();
      ctx.restore();
    };

    for (let r = 0; r < 3; r++) {
      const y = 196 + r * 178;
      ctx.fillStyle = 'rgba(34,70,82,0.12)';
      ctx.fillRect(22, y + 124, 362, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(22, y + 124, 362, 3);
      for (let c = 0; c < 4; c++) {
        const x = 34 + c * 87;
        drawCan(x, y + 14, 60, 102, drinkColors[r * 4 + c], r * 4 + c);
        // price
        ctx.fillStyle = '#1b3b4a';
        ctx.font = `700 17px ${JP_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(warm ? '¥120' : '¥150', x + 30, y + 152);
      }
    }

    // right control column
    ctx.fillStyle = 'rgba(20,48,58,0.08)';
    ctx.fillRect(396, 166, 100, 574);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 2; c++) {
        const x = 408 + c * 40;
        const y = 190 + r * 66;
        ctx.fillStyle = warm ? '#a83a2b' : '#1a8b92';
        roundRect(ctx, x, y, 30, 22, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        roundRect(ctx, x + 4, y + 3, 22, 8, 3);
        ctx.fill();
      }
    }
    // coin unit
    ctx.fillStyle = '#2a343d';
    roundRect(ctx, 404, 606, 84, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#12181d';
    roundRect(ctx, 414, 616, 20, 26, 3);
    ctx.fill();
    ctx.fillStyle = '#f3d36a';
    roundRect(ctx, 446, 616, 32, 6, 2);
    ctx.fill();
    // bill slot
    ctx.fillStyle = '#1b2229';
    roundRect(ctx, 404, 668, 84, 10, 3);
    ctx.fill();

    // dispenser
    const disp = ctx.createLinearGradient(0, 760, 0, h);
    disp.addColorStop(0, '#1a2229');
    disp.addColorStop(1, '#0b0f13');
    ctx.fillStyle = disp;
    ctx.fillRect(18, 764, 476, 196);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(40, 790, 432, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, 60, 812, 392, 96, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 66, 818, 380, 14, 7);
    ctx.fill();

    // bottom band
    ctx.fillStyle = warm ? '#7a241c' : '#00549a';
    ctx.fillRect(0, 962, w, 62);
    ctx.fillStyle = '#fff3dc';
    ctx.font = `800 28px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(warm ? 'LAWSON COFFEE' : 'LAWSON DRINK', 256, 1002);

    // light sheen
    const sheen = ctx.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    grain(ctx, w, h, 0.05, 21 + variant);
  });
  return _vending[variant];
}

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}

/* ------------------------------- fridge wall ----------------------- */

let _fridge;
export function fridgeTexture() {
  if (_fridge) return _fridge;
  _fridge = canvasTexture(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.12, '#f4fbff');
    bg.addColorStop(0.65, '#dff2fa');
    bg.addColorStop(1, '#c4e4f1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // ceiling light boxes
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(40 + i * 250, 12, 140, 12);
    }

    const colors = ['#4aa8ea', '#8bdc5f', '#ffbf45', '#ee5560', '#f6f2e5', '#9a6df2', '#ff86b3', '#3ed8c5', '#ffd94a', '#5d7cf0', '#f07a36', '#bdefff', '#55c98d', '#e8b23d'];
    for (let row = 0; row < 3; row++) {
      const baseY = 120 + row * 126;
      // shelf
      ctx.fillStyle = 'rgba(50,90,105,0.80)';
      ctx.fillRect(18, baseY + 78, w - 36, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(18, baseY + 78, w - 36, 3);
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 82;
        const cw = 48 + (i % 3) * 6;
        const ch = 66 + (i % 4) * 5;
        const col = colors[(row * 5 + i) % colors.length];
        const y = baseY + 78 - ch;
        // bottle silhouette
        ctx.fillStyle = shade(col, -0.3);
        roundRect(ctx, x, y, cw, ch, 9);
        ctx.fill();
        ctx.fillStyle = col;
        roundRect(ctx, x + 3, y + 4, cw - 6, ch - 8, 7);
        ctx.fill();
        // cap
        ctx.fillStyle = '#e9f1f4';
        roundRect(ctx, x + cw / 2 - 7, y - 9, 14, 12, 3);
        ctx.fill();
        // label
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        roundRect(ctx, x + 7, y + ch * 0.38, cw - 14, ch * 0.26, 3);
        ctx.fill();
        ctx.fillStyle = shade(col, -0.45);
        ctx.font = '700 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DRINK', x + cw / 2, y + ch * 0.55);
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 7, y + 9, 4, ch - 20);
      }
      // price rail
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(18, baseY + 92, w - 36, 16);
      ctx.fillStyle = 'rgba(30,60,70,0.7)';
      ctx.font = '700 9px sans-serif';
      for (let i = 0; i < 12; i++) {
        ctx.textAlign = 'center';
        ctx.fillText('¥' + (120 + ((i * 7 + row * 9) % 5) * 10), 48 + i * 82, baseY + 104);
      }
    }
    // glass door mullions
    for (let x = 0; x <= w; x += 256) {
      ctx.fillStyle = 'rgba(25,55,70,0.32)';
      ctx.fillRect(x - 5, 0, 10, h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x - 2, 0, 3, h);
    }
    // reflection diagonal
    const refl = ctx.createLinearGradient(0, h, w, 0);
    refl.addColorStop(0, 'rgba(255,255,255,0)');
    refl.addColorStop(0.5, 'rgba(255,255,255,0.15)');
    refl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = refl;
    ctx.fillRect(0, 0, w, h);
  });
  return _fridge;
}

/* ------------------------------- posters --------------------------- */

const _posters = {};
export function posterTexture(kind = 'oden') {
  if (_posters[kind]) return _posters[kind];
  _posters[kind] = canvasTexture(512, 760, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const r = 26;
    ctx.save();
    roundRect(ctx, 8, 8, w - 16, h - 16, r);
    ctx.clip();

    if (kind === 'oden') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fff4d8');
      g.addColorStop(1, '#ffd9a3');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d84b3d';
      ctx.fillRect(0, 0, w, 132);
      ctx.fillStyle = '#fff8e8';
      ctx.font = `900 82px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('おでん', w / 2, 98);
      // pot
      ctx.fillStyle = '#8c5a33';
      ctx.beginPath();
      ctx.ellipse(256, 468, 164, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9c17d';
      ctx.beginPath();
      ctx.ellipse(256, 442, 150, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const x = 150 + i * 42;
        ctx.fillStyle = ['#ffe8a8', '#f0a94c', '#8cc46d', '#f7f1da', '#d9663f', '#fff0b8'][i];
        ctx.beginPath();
        ctx.ellipse(x, 432 - (i % 2) * 10, 23, 18, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(190 + i * 62, 380);
        ctx.bezierCurveTo(170 + i * 62, 330, 220 + i * 62, 300, 196 + i * 62, 254);
        ctx.stroke();
      }
      ctx.fillStyle = '#7c3a25';
      ctx.font = `800 46px ${JP_FONT}`;
      ctx.fillText('はじめました', 256, 618);
      ctx.fillStyle = '#d84b3d';
      ctx.font = `900 66px ${JP_FONT}`;
      ctx.fillText('90円〜', 256, 690);
      ctx.fillStyle = C.lawson;
      ctx.font = `700 22px ${JP_FONT}`;
      ctx.fillText('LAWSON', 256, 728);
    } else if (kind === 'coffee') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#4a2a20');
      g.addColorStop(1, '#20110d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffcf7e';
      ctx.font = `900 64px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOT', 256, 96);
      // cup
      ctx.fillStyle = '#f9f1e0';
      roundRect(ctx, 140, 334, 232, 208, 18);
      ctx.fill();
      ctx.fillStyle = '#d8c6a8';
      roundRect(ctx, 140, 330, 232, 30, 12);
      ctx.fill();
      ctx.fillStyle = '#5a3521';
      roundRect(ctx, 168, 388, 176, 40, 8);
      ctx.fill();
      ctx.fillStyle = '#f9f1e0';
      ctx.font = `900 34px ${JP_FONT}`;
      ctx.fillText('LAWSON', 256, 468);
      ctx.font = `500 22px ${JP_FONT}`;
      ctx.fillText('COFFEE', 256, 500);
      // steam
      ctx.strokeStyle = 'rgba(255,245,225,0.72)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(220 + i * 70, 300);
        ctx.bezierCurveTo(200 + i * 70, 250, 244 + i * 70, 224, 224 + i * 70, 176);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe7b4';
      ctx.font = `800 82px ${JP_FONT}`;
      ctx.fillText('100円', 256, 634);
      ctx.fillStyle = 'rgba(255,246,226,0.7)';
      ctx.font = `500 26px ${JP_FONT}`;
      ctx.fillText('あったか〜い', 256, 684);
    } else if (kind === 'karaage') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffd84e');
      g.addColorStop(1, '#ff9e2e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c8382c';
      ctx.beginPath();
      ctx.arc(256, 284, 186, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = '#f6b23c';
        const x = 180 + (i % 4) * 52;
        const y = 258 + Math.floor(i / 4) * 52;
        ctx.beginPath();
        ctx.ellipse(x, y, 32, 25, i * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d98923';
        ctx.beginPath();
        ctx.ellipse(x - 6, y - 6, 12, 8, i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff8e6';
      ctx.font = `900 92px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('からあげ', 256, 552);
      ctx.fillStyle = '#c8382c';
      ctx.font = `900 74px ${JP_FONT}`;
      ctx.fillText('20% OFF', 256, 640);
      ctx.fillStyle = '#5a2a12';
      ctx.font = `700 28px ${JP_FONT}`;
      ctx.fillText('揚げたて ホットスナック', 256, 692);
    } else if (kind === 'atm') {
      ctx.fillStyle = '#0f3c50';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1c8a7c';
      ctx.fillRect(0, 0, w, 118);
      ctx.fillStyle = '#fff6e2';
      ctx.font = `900 66px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('ATM', 256, 84);
      // machine
      ctx.fillStyle = '#dfe9ec';
      roundRect(ctx, 112, 190, 288, 350, 24);
      ctx.fill();
      ctx.fillStyle = '#27404e';
      roundRect(ctx, 144, 224, 224, 140, 12);
      ctx.fill();
      ctx.fillStyle = '#79c9d9';
      ctx.fillRect(162, 244, 188, 8);
      ctx.fillRect(162, 268, 130, 8);
      ctx.fillStyle = '#7d8f99';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        roundRect(ctx, 150 + j * 56, 306 + i * 17, 40, 9, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#b9c6cc';
      roundRect(ctx, 146, 398, 220, 80, 10);
      ctx.fill();
      ctx.fillStyle = '#4c5c66';
      ctx.font = `700 30px ${JP_FONT}`;
      ctx.fillText('¥ 24H', 256, 600);
      ctx.fillStyle = '#fff6e2';
      ctx.font = `800 48px ${JP_FONT}`;
      ctx.fillText('24時間', 256, 660);
      ctx.fillStyle = 'rgba(255,246,226,0.72)';
      ctx.font = `500 26px ${JP_FONT}`;
      ctx.fillText('手数料無料', 256, 704);
    } else if (kind === 'new') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffd8e6');
      g.addColorStop(1, '#ff8db4');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff7ea';
      ctx.beginPath();
      ctx.arc(256, 290, 200, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9557e';
      ctx.font = `900 58px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('新発売', 256, 112);
      // bottle
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 196, 210, 120, 250, 22);
      ctx.fill();
      ctx.fillStyle = '#ffcadb';
      roundRect(ctx, 210, 300, 92, 120, 10);
      ctx.fill();
      ctx.fillStyle = '#e9557e';
      ctx.font = `800 30px ${JP_FONT}`;
      ctx.fillText('いちご', 256, 350);
      ctx.fillText('MILK', 256, 386);
      ctx.fillStyle = '#f7a6c2';
      ctx.beginPath();
      ctx.moveTo(256, 420);
      ctx.bezierCurveTo(236, 445, 240, 470, 256, 486);
      ctx.bezierCurveTo(272, 470, 276, 445, 256, 420);
      ctx.fill();
      ctx.fillStyle = '#fff7ea';
      ctx.font = `900 76px ${JP_FONT}`;
      ctx.fillText('いちごミルク', 256, 592);
      ctx.fillStyle = '#8b3550';
      ctx.font = `700 30px ${JP_FONT}`;
      ctx.fillText('あまくて、しあわせ。', 256, 644);
      ctx.fillStyle = '#e9557e';
      ctx.font = `800 26px ${JP_FONT}`;
      ctx.fillText('¥ 158', 256, 686);
    }

    // bottom brand strip
    ctx.fillStyle = 'rgba(0,60,110,0.9)';
    ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = '#fff6e2';
    ctx.font = `700 17px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('LAWSON ・ 星町一丁目店', w / 2, h - 12);

    grain(ctx, w, h, 0.05, kind.length * 17);
    ctx.restore();

    // cut corners
    ctx.globalCompositeOperation = 'destination-in';
    roundRect(ctx, 8, 8, w - 16, h - 16, r);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  });
  return _posters[kind];
}

/* ------------------------------- magazines ------------------------- */

let _magazine;
export function magazineTexture() {
  if (_magazine) return _magazine;
  _magazine = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cfc7b6';
    ctx.fillRect(0, 0, w, h);
    const covers = ['#e8433f', '#f3c945', '#4db5d8', '#8dcb5d', '#f08ab4', '#f7f2e6', '#6b62c9', '#ef8c3e', '#49b8a3', '#d85b8d', '#4d6ee8', '#f2e1a0'];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        const x = 18 + i * 166;
        const y = 22 + row * 244;
        const cw = 144;
        const ch = 214;
        ctx.save();
        ctx.fillStyle = 'rgba(20,25,30,0.28)';
        ctx.fillRect(x + 6, y + 6, cw, ch);
        ctx.fillStyle = covers[(i + row * 5) % covers.length];
        ctx.fillRect(x, y, cw, ch);
        // faux cover art
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(x + cw * 0.68, y + ch * 0.52, cw * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,40,55,0.55)';
        ctx.beginPath();
        ctx.arc(x + cw * 0.68, y + ch * 0.44, cw * 0.2, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(25,35,45,0.75)';
        ctx.beginPath();
        ctx.ellipse(x + cw * 0.68, y + ch * 0.78, cw * 0.3, ch * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // headline
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${row ? 26 : 30}px ${JP_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(['明星', '週刊', 'コミック', 'CITY', 'GLOW', 'POP'][i], x + 10, y + 34);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(x + 10, y + 46, 82, 8);
        ctx.fillStyle = 'rgba(20,30,40,0.7)';
        ctx.fillRect(x + 10, y + ch - 30, cw - 20, 16);
        ctx.restore();
      }
      // shelf rail
      ctx.fillStyle = '#7b7466';
      ctx.fillRect(10, 240 + row * 244, w - 20, 10);
    }
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.1)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });
  return _magazine;
}

/* ------------------------------- surfaces -------------------------- */

let _floor, _sidewalk, _asphalt, _concrete, _tileWall, _shutter, _plaster;

export function floorTexture() {
  if (_floor) return _floor;
  _floor = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d8cdb8';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const l = 232 + ((x * 13 + y * 7) % 9);
        ctx.fillStyle = `rgb(${l},${l - 8},${l - 26})`;
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
        // bevel
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, 3);
        ctx.fillStyle = 'rgba(120,105,80,0.18)';
        ctx.fillRect(x * s + 3, (y + 1) * s - 8, s - 6, 4);
        // tiny speckles
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = 'rgba(130,118,96,0.14)';
          ctx.fillRect(x * s + 8 + ((i * 37 + x * 11) % (s - 20)), y * s + 12 + ((i * 53 + y * 19) % (s - 24)), 2, 2);
        }
      }
    }
    ctx.strokeStyle = 'rgba(120,108,88,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s, 0);
      ctx.lineTo(i * s, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * s);
      ctx.lineTo(w, i * s);
      ctx.stroke();
    }
    grain(ctx, w, h, 0.08, 3);
  }, { repeat: [6, 5] });
  return _floor;
}

export function sidewalkTexture() {
  if (_sidewalk) return _sidewalk;
  _sidewalk = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8e94a0';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 128 + ((x * 7 + y * 11) % 18);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 14})`;
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, 4);
        ctx.fillStyle = 'rgba(30,35,48,0.18)';
        ctx.fillRect(x * s + 3, (y + 1) * s - 9, s - 6, 4);
      }
    }
    ctx.strokeStyle = 'rgba(45,50,64,0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s, 0);
      ctx.lineTo(i * s, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * s);
      ctx.lineTo(w, i * s);
      ctx.stroke();
    }
    grain(ctx, w, h, 0.1, 9);
  }, { repeat: [18, 18] });
  return _sidewalk;
}

export function asphaltTexture() {
  if (_asphalt) return _asphalt;
  _asphalt = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2c3142';
    ctx.fillRect(0, 0, w, h);
    let s = 7;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 2800; i++) {
      const v = 40 + rnd() * 60;
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 16},${0.18 + rnd() * 0.25})`;
      const r = 0.6 + rnd() * 2.2;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // wet patches
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = 'rgba(140,165,205,0.035)';
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 110, 15 + rnd() * 40, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    grain(ctx, w, h, 0.15, 13);
  }, { repeat: [7, 7] });
  return _asphalt;
}

export function concreteTexture() {
  if (_concrete) return _concrete;
  _concrete = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8c8b86';
    ctx.fillRect(0, 0, w, h);
    let s = 31;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 900; i++) {
      const a = 0.02 + rnd() * 0.06;
      ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(30,32,40,${a})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 30, 1 + rnd() * 15, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // stains running down
    for (let i = 0; i < 12; i++) {
      const x = rnd() * w;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(40,45,55,0.12)');
      g.addColorStop(0.5, 'rgba(40,45,55,0.02)');
      g.addColorStop(1, 'rgba(40,45,55,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 2 + rnd() * 22, h * (0.3 + rnd() * 0.7));
    }
    grain(ctx, w, h, 0.12, 17);
  }, { repeat: [3, 3] });
  return _concrete;
}

export function tileWallTexture() {
  if (_tileWall) return _tileWall;
  _tileWall = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#554e47';
    ctx.fillRect(0, 0, w, h);
    const n = 8;
    const s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 84 + ((x * 5 + y * 9) % 16);
        ctx.fillStyle = `rgb(${v + 18},${v + 6},${v - 4})`;
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
        ctx.fillStyle = 'rgba(255,235,210,0.06)';
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, 3);
      }
    }
    ctx.fillStyle = 'rgba(30,28,28,0.45)';
    for (let i = 0; i <= n; i++) {
      ctx.fillRect(i * s - 1, 0, 2, h);
      ctx.fillRect(0, i * s - 1, w, 2);
    }
    grain(ctx, w, h, 0.1, 23);
  }, { repeat: [2, 3] });
  return _tileWall;
}

export function shutterTexture() {
  if (_shutter) return _shutter;
  _shutter = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5b6472';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      const g = ctx.createLinearGradient(0, y, 0, y + 22);
      g.addColorStop(0, 'rgba(255,255,255,0.20)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.03)');
      g.addColorStop(0.85, 'rgba(10,12,18,0.28)');
      g.addColorStop(1, 'rgba(10,12,18,0.4)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 22);
    }
    // stickers
    ctx.save();
    ctx.translate(96, 330);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#f3e6c8';
    ctx.fillRect(0, 0, 122, 54);
    ctx.fillStyle = '#c8443a';
    ctx.font = `800 24px ${JP_FONT}`;
    ctx.fillText('営業中', 12, 36);
    ctx.restore();
    ctx.save();
    ctx.translate(300, 240);
    ctx.rotate(0.05);
    ctx.fillStyle = 'rgba(40,80,140,0.85)';
    ctx.fillRect(0, 0, 90, 90);
    ctx.fillStyle = '#e9f1ff';
    ctx.font = `700 19px ${JP_FONT}`;
    ctx.fillText('求人', 12, 30);
    ctx.fillText('募集中', 12, 56);
    ctx.restore();
    // graffiti scribble
    ctx.strokeStyle = 'rgba(255,140,170,0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(40, 160);
    ctx.bezierCurveTo(90, 120, 120, 200, 170, 160);
    ctx.stroke();
    grain(ctx, w, h, 0.1, 29);
  }, { repeat: [1, 1] });
  return _shutter;
}

export function plasterTexture() {
  if (_plaster) return _plaster;
  _plaster = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8bfae';
    ctx.fillRect(0, 0, w, h);
    let s = 91;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(90,84,76,${0.02 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 3 + rnd() * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    // patch seams
    ctx.strokeStyle = 'rgba(95,88,78,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    grain(ctx, w, h, 0.1, 37);
  }, { repeat: [2, 2] });
  return _plaster;
}

/* ------------------------------- misc signs ------------------------ */

let _street, _pSign, _mat, _bulletin, _plaque, _bikeSign, _roadText, _hotSign;

export function streetSignTexture() {
  if (_street) return _street;
  _street = canvasTexture(512, 220, (ctx, w, h) => {
    ctx.fillStyle = '#174a86';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8eef5';
    ctx.lineWidth = 7;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#f5f8fb';
    ctx.textAlign = 'center';
    ctx.font = `800 72px ${JP_FONT}`;
    ctx.fillText('星町 1丁目', w / 2, 100);
    ctx.font = `500 24px ${JP_FONT}`;
    ctx.fillStyle = 'rgba(230,238,248,0.85)';
    ctx.fillText('HOSHIMACHI 1-CHOME', w / 2, 148);
    ctx.font = `500 18px ${JP_FONT}`;
    ctx.fillText('★  LAWSON 前', w / 2, 182);
    grain(ctx, w, h, 0.04, 41);
  });
  return _street;
}

export function parkSignTexture() {
  if (_pSign) return _pSign;
  _pSign = canvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f5f7f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2b4c78';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#2b4c78';
    ctx.font = `900 168px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('P', w / 2, 180);
    ctx.font = `700 28px ${JP_FONT}`;
    ctx.fillText('24H', w / 2, 236);
    ctx.fillStyle = '#cf4c3f';
    ctx.font = `600 20px ${JP_FONT}`;
    ctx.fillText('LAWSON', w / 2, 280);
  });
  return _pSign;
}

export function matTexture() {
  if (_mat) return _mat;
  _mat = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3c4149';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#b7bcc4';
    ctx.textAlign = 'center';
    ctx.font = `700 54px ${JP_FONT}`;
    ctx.fillText('WELCOME', w / 2, 130);
    ctx.font = `700 42px ${JP_FONT}`;
    ctx.fillText('ローソン', w / 2, 186);
    // texture strokes
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect((i * 71) % w, (i * 37) % h, 6, 1.5);
    }
  });
  return _mat;
}

export function bulletinTexture() {
  if (_bulletin) return _bulletin;
  _bulletin = canvasTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#a8825a';
    ctx.fillRect(0, 0, w, h);
    let s = 3;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 2200; i++) {
      const v = 100 + rnd() * 90;
      ctx.fillStyle = `rgba(${v},${v * 0.78},${v * 0.55},0.3)`;
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    const papers = [
      { x: 46, y: 44, w: 190, h: 250, bg: '#f6f1e2', head: '#c94b3e', t: '夏祭り' },
      { x: 268, y: 68, w: 160, h: 198, bg: '#e9f1f2', head: '#2b6b8f', t: '防災訓練' },
      { x: 460, y: 40, w: 240, h: 176, bg: '#f3e7cf', head: '#82602f', t: '星町だより' },
      { x: 88, y: 320, w: 200, h: 150, bg: '#f4f0e3', head: '#3e7a5a', t: '資源回収' },
      { x: 328, y: 300, w: 260, h: 170, bg: '#f7eee0', head: '#b2543c', t: '子猫の里親' },
    ];
    for (const p of papers) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((rnd() - 0.5) * 0.06);
      ctx.fillStyle = 'rgba(30,20,10,0.25)';
      ctx.fillRect(5, 7, p.w, p.h);
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, p.w, p.h);
      ctx.fillStyle = p.head;
      ctx.font = `800 30px ${JP_FONT}`;
      ctx.fillText(p.t, 12, 40);
      ctx.fillStyle = 'rgba(50,50,50,0.5)';
      for (let i = 0; i < 5; i++) ctx.fillRect(12, 58 + i * 18, p.w - 24 - (i % 3) * 20, 5);
      ctx.fillStyle = 'rgba(50,50,50,0.35)';
      for (let i = 0; i < 4; i++) ctx.fillRect(12, p.h - 52 + i * 9, p.w - 40, 3);
      // pin
      ctx.fillStyle = '#d94f45';
      ctx.beginPath();
      ctx.arc(p.w / 2, 10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(p.w / 2 - 2, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // small flyers
    ctx.save();
    ctx.translate(570, 300);
    ctx.rotate(0.08);
    ctx.fillStyle = '#fde3a8';
    ctx.fillRect(0, 0, 110, 120);
    ctx.fillStyle = '#c94b3e';
    ctx.font = `800 22px ${JP_FONT}`;
    ctx.fillText('おでん', 10, 34);
    ctx.font = `600 15px ${JP_FONT}`;
    ctx.fillText('はじめました', 10, 58);
    ctx.fillStyle = '#3f5d4c';
    ctx.fillRect(10, 74, 90, 30);
    ctx.restore();
    grain(ctx, w, h, 0.05, 47);
  });
  return _bulletin;
}

export function plaqueTexture() {
  if (_plaque) return _plaque;
  _plaque = canvasTexture(512, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c9a86a');
    g.addColorStop(0.5, '#a5834a');
    g.addColorStop(1, '#87663b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(60,40,15,0.7)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#2e2417';
    ctx.textAlign = 'center';
    ctx.font = `700 40px ${JP_FONT}`;
    ctx.fillText('LAWSON ・ 星町一丁目', w / 2, 66);
    ctx.font = `500 20px ${JP_FONT}`;
    ctx.fillText('RAINY CORNER  —  COLLECTOR’S MODEL', w / 2, 98);
    // screws
    for (const x of [26, w - 26]) {
      ctx.fillStyle = '#6a502d';
      ctx.beginPath();
      ctx.arc(x, 64, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return _plaque;
}

export function bikeParkTexture() {
  if (_bikeSign) return _bikeSign;
  _bikeSign = canvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f2f4f3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#245b8f';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#245b8f';
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${JP_FONT}`;
    ctx.fillText('駐輪場', w / 2, 72);
    ctx.font = `600 20px ${JP_FONT}`;
    ctx.fillText('BIKE PARKING', w / 2, 104);
    ctx.strokeStyle = '#c9503e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, 130, 14, 0, Math.PI * 2);
    ctx.stroke();
  });
  return _bikeSign;
}

export function roadTextTexture(text = '止まれ') {
  if (_roadText) return _roadText;
  _roadText = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(233,238,244,0.92)';
    ctx.textAlign = 'center';
    ctx.font = `900 150px ${JP_FONT}`;
    ctx.fillText(text, w / 2, 180);
    // worn paint speckles
    ctx.globalCompositeOperation = 'destination-out';
    let s = 7;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.2 + rnd() * 0.8})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3);
    }
    ctx.globalCompositeOperation = 'source-over';
  });
  return _roadText;
}

export function hotSignTexture() {
  if (_hotSign) return _hotSign;
  _hotSign = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b73627';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd66e';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.font = `900 108px ${JP_FONT}`;
    ctx.fillText('HOT', w / 2, 132);
    ctx.font = `700 34px ${JP_FONT}`;
    ctx.fillText('できたて ホットスナック', w / 2, 190);
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = 'rgba(255,240,200,0.6)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(120 + i * 270, 48);
      ctx.bezierCurveTo(100 + i * 270, 24, 140 + i * 270, 16, 126 + i * 270, 0);
      ctx.stroke();
    }
  });
  return _hotSign;
}

/* ------------------------------- glass / reflection ----------------- */

let _streak, _windowRefl, _droplets, _cone;

export function streakTexture() {
  if (_streak) return _streak;
  _streak = canvasTexture(256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 32 + ((i * 37) % 11);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.22, `rgba(255,255,255,${0.14 + (i % 3) * 0.06})`);
      g.addColorStop(0.62, `rgba(255,255,255,${0.22 + (i % 2) * 0.08})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 20, 4 + (i % 3) * 4, h - 40);
    }
    // soft blurred core
    const core = ctx.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, h * 0.5);
    core.addColorStop(0, 'rgba(255,255,255,0.30)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);
    // horizontal rain-wobble gaps
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 30; y < h; y += 34) {
      ctx.fillStyle = `rgba(0,0,0,${0.25 + (y % 3) * 0.1})`;
      ctx.fillRect(0, y + (y % 17), w, 3);
    }
    ctx.globalCompositeOperation = 'source-over';
  });
  return _streak;
}

export function windowReflectionTexture() {
  if (_windowRefl) return _windowRefl;
  const W = 1024, H = 512;
  const tmp = makeCanvas(W, H);
  const t = tmp.getContext('2d');
  const bars = [
    { x: 34, w: 74, c: [255, 188, 112], a: 0.8 },
    { x: 118, w: 38, c: [255, 222, 164], a: 0.5 },
    { x: 218, w: 86, c: [255, 200, 128], a: 0.85 },
    { x: 360, w: 36, c: [255, 224, 170], a: 0.5 },
    { x: 444, w: 98, c: [255, 180, 96], a: 0.9 },
    { x: 606, w: 44, c: [255, 224, 170], a: 0.45 },
    { x: 690, w: 78, c: [255, 198, 122], a: 0.8 },
    { x: 812, w: 34, c: [255, 226, 178], a: 0.45 },
    { x: 884, w: 92, c: [255, 182, 102], a: 0.85 },
  ];
  t.clearRect(0, 0, W, H);
  for (const b of bars) {
    const g = t.createLinearGradient(0, 0, 0, H * 0.74);
    g.addColorStop(0, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},${b.a})`);
    g.addColorStop(0.32, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},${b.a * 0.55})`);
    g.addColorStop(0.7, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},0.12)`);
    g.addColorStop(1, 'rgba(255,220,160,0)');
    t.fillStyle = g;
    t.fillRect(b.x, 0, b.w, H * 0.74);
    // break the reflection into wet wobbles
    t.globalCompositeOperation = 'destination-out';
    for (let y = 18; y < H * 0.74; y += 20) {
      t.fillStyle = `rgba(0,0,0,${0.14 + (y % 4) * 0.05})`;
      t.fillRect(b.x - 4, y + (y % 9), b.w + 8, 2 + (y % 4));
    }
    t.globalCompositeOperation = 'source-over';
  }
  // cool glints
  const cool = t.createLinearGradient(0, 0, W, 0);
  cool.addColorStop(0, 'rgba(90,235,215,0.12)');
  cool.addColorStop(0.55, 'rgba(120,190,255,0.05)');
  cool.addColorStop(1, 'rgba(255,120,175,0.05)');
  t.fillStyle = cool;
  t.fillRect(0, 0, W, H);

  _windowRefl = canvasTexture(W, H, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // soft teal sign band right at the facade
    const sign = ctx.createLinearGradient(0, 0, 0, h * 0.16);
    sign.addColorStop(0, 'rgba(120,236,216,0.22)');
    sign.addColorStop(1, 'rgba(120,236,216,0)');
    ctx.fillStyle = sign;
    ctx.fillRect(0, 0, w, h * 0.16);
    // blur the bars so they read as wet reflections
    ctx.save();
    ctx.filter = 'blur(11px)';
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
    // fade towards the viewer
    ctx.globalCompositeOperation = 'destination-out';
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.55, 'rgba(0,0,0,0.14)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  });
  return _windowRefl;
}

export function dropletTexture() {
  if (_droplets) return _droplets;
  _droplets = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    let s = 17;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 130; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 1 + rnd() * 3.4;
      ctx.fillStyle = 'rgba(235,245,255,0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      if (rnd() > 0.9) {
        ctx.strokeStyle = 'rgba(230,242,255,0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + r);
        ctx.lineTo(x + rnd() * 3 - 1.5, y + r + 8 + rnd() * 26);
        ctx.stroke();
      }
    }
  });
  return _droplets;
}

export function coneTexture() {
  if (_cone) return _cone;
  _cone = canvasTexture(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,240,205,0.55)');
    g.addColorStop(0.35, 'rgba(255,235,190,0.20)');
    g.addColorStop(1, 'rgba(255,235,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soft horizontal edge
    const side = ctx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,0.55)');
    side.addColorStop(0.25, 'rgba(0,0,0,0)');
    side.addColorStop(0.75, 'rgba(0,0,0,0)');
    side.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = side;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  });
  return _cone;
}

/* ------------------------------- facades / neon -------------------- */

const _neon = {};
export function neonSignTexture(text = 'スナック 星', opts = {}) {
  const key = text + (opts.color || '');
  if (_neon[key]) return _neon[key];
  const color = opts.color || '#ff6fa8';
  const vertical = opts.vertical !== false;
  const W = vertical ? 200 : 640;
  const H = vertical ? 760 : 220;
  _neon[key] = canvasTexture(W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(14,16,26,0.94)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,140,160,0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.fillStyle = color;
    if (vertical) {
      const chars = [...text];
      const step = (h - 80) / chars.length;
      chars.forEach((ch, i) => {
        ctx.font = `700 ${Math.min(58, step * 0.8)}px ${JP_FONT}`;
        ctx.fillText(ch, w / 2, 50 + step * (i + 0.5));
      });
    } else {
      ctx.font = `700 84px ${JP_FONT}`;
      ctx.fillText(text, w / 2, h / 2);
    }
    // second pass for hot core
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.8;
    if (vertical) {
      const chars = [...text];
      const step = (h - 80) / chars.length;
      chars.forEach((ch, i) => {
        ctx.font = `700 ${Math.min(58, step * 0.8)}px ${JP_FONT}`;
        ctx.fillText(ch, w / 2, 50 + step * (i + 0.5));
      });
    } else {
      ctx.font = `700 84px ${JP_FONT}`;
      ctx.fillText(text, w / 2, h / 2);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  });
  return _neon[key];
}

export function facadeTexture(opts = {}) {
  const {
    base = '#333845',
    cols = 5,
    rows = 6,
    lit = 0.45,
    warm = true,
  } = opts;
  const W = 512;
  const H = 512;
  return canvasTexture(W, H, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    grain(ctx, w, h, 0.1, Math.floor(cols * 31 + rows * 17));
    const mx = 34;
    const my = 30;
    const cw = (w - mx * 2) / cols;
    const ch = (h - my * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = mx + c * cw + cw * 0.16;
        const y = my + r * ch + ch * 0.16;
        const ww = cw * 0.68;
        const wh = ch * 0.62;
        const on = ((r * 7 + c * 13 + cols) % 10) / 10 < lit;
        ctx.fillStyle = 'rgba(10,14,22,0.8)';
        ctx.fillRect(x - 2, y - 2, ww + 4, wh + 4);
        if (on) {
          const g = ctx.createLinearGradient(0, y, 0, y + wh);
          if (warm) {
            g.addColorStop(0, 'rgba(255,231,172,0.95)');
            g.addColorStop(1, 'rgba(255,190,110,0.5)');
          } else {
            g.addColorStop(0, 'rgba(184,225,255,0.95)');
            g.addColorStop(1, 'rgba(110,175,225,0.45)');
          }
          ctx.fillStyle = g;
          ctx.fillRect(x, y, ww, wh);
          // curtain / mullion
          ctx.fillStyle = 'rgba(70,60,50,0.25)';
          ctx.fillRect(x + ww * 0.48, y, 2, wh);
          ctx.fillRect(x, y + wh * 0.5, ww, 2);
          ctx.fillStyle = 'rgba(35,45,60,0.2)';
          ctx.fillRect(x, y, ww, 3);
        } else {
          ctx.fillStyle = 'rgba(40,55,75,0.25)';
          ctx.fillRect(x, y, ww, wh);
          ctx.fillStyle = 'rgba(150,185,220,0.06)';
          ctx.fillRect(x, y, ww, wh * 0.4);
        }
        // sill
        ctx.fillStyle = 'rgba(15,18,26,0.35)';
        ctx.fillRect(x - 4, y + wh + 2, ww + 8, 4);
      }
    }
    // horizontal floor bands
    for (let r = 1; r < rows; r++) {
      ctx.fillStyle = 'rgba(10,13,20,0.22)';
      ctx.fillRect(0, my + r * ch - 5, w, 5);
    }
  });
}

/* ------------------------------- rain / steam ---------------------- */

let _rain, _steam;
export function rainStreakTexture() {
  if (_rain) return _rain;
  _rain = canvasTexture(32, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.28, 'rgba(230,242,255,0.75)');
    g.addColorStop(0.7, 'rgba(230,242,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(w / 2 - 2, 0, 4, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(w / 2 - 0.5, 24, 1, h - 60);
  });
  return _rain;
}

export function steamTexture() {
  if (_steam) return _steam;
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  _steam = new THREE.CanvasTexture(c);
  _steam.colorSpace = THREE.SRGBColorSpace;
  return _steam;
}
