/**
 * Global render-quality profile.
 * Desktop gets the full "showcase" settings; touch / small screens stay
 * lighter so the scene remains usable on phones and tablets.
 */
const coarse = window.matchMedia('(pointer: coarse)').matches;
const compact = Math.min(window.innerWidth, window.innerHeight) < 760;
const low = coarse || compact;

export function pixelRatioFor(width, height) {
  // Render above 1x on desktop (supersampling on non-Retina screens),
  // capped by a pixel budget so a 4K window cannot explode the buffer.
  const cap = low ? 1.25 : 2;
  const budget = low ? 2.8e6 : 10.5e6;
  return Math.max(1, Math.min(cap, Math.sqrt(budget / Math.max(1, width * height))));
}

export const QUALITY = {
  low,
  dprCap: low ? 1.25 : 2,
  msaa: low ? 2 : 4,
  textureScale: low ? 1.1 : 2.25,
  shadowEnabled: !low,
  shadowMap: low ? 1024 : 4096,
  shadowRadius: low ? 2 : 3.2,
  bloomStrength: low ? 0.42 : 0.56,
  bloomRadius: low ? 0.55 : 0.74,
  bloomThreshold: low ? 1.0 : 0.95,
  exposure: low ? 0.94 : 0.975,
  rainCount: low ? 1800 : 4200,
};
