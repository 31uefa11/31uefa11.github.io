import * as THREE from 'three';

export const Ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  inOutQuint: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),
};

export class Timeline {
  constructor() {
    this.time = 0;
    this.duration = 0;
    this.items = [];
    this.finished = false;
    this.onDone = null;
  }

  add(item) {
    const delay = item.delay ?? 0;
    const duration = Math.max(item.duration ?? 0.8, 0.0001);
    const it = {
      ...item,
      delay,
      duration,
      start: delay,
      end: delay + duration,
      started: false,
      ended: false,
      ease: item.ease || Ease.outCubic,
    };
    this.items.push(it);
    this.duration = Math.max(this.duration, it.end);
    return it;
  }

  update(dt) {
    if (this.finished) return;
    this.time += dt;
    for (const it of this.items) {
      if (!it.started && this.time >= it.start) {
        it.started = true;
        it.onStart?.();
      }
      if (!it.started) continue;
      if (it.ended) continue;
      const raw = Math.min(1, Math.max(0, (this.time - it.start) / it.duration));
      const t = it.ease(raw);
      it.onUpdate?.(t, raw);
      if (raw >= 1) {
        it.ended = true;
        it.onComplete?.();
      }
    }
    if (this.time >= this.duration && !this.finished) {
      this.finished = true;
      this.onDone?.();
    }
  }

  seek(target) {
    this.time = Math.max(0, target);
    for (const it of this.items) {
      it.started = false;
      it.ended = false;
    }
    for (const it of this.items) {
      if (this.time < it.start) continue;
      it.started = true;
      it.onStart?.();
      const raw = Math.min(1, (this.time - it.start) / it.duration);
      const t = it.ease(raw);
      it.onUpdate?.(t, raw);
      if (raw >= 1) {
        it.ended = true;
        it.onComplete?.();
      }
    }
    this.finished = this.time >= this.duration;
  }

  finish() {
    for (const it of this.items) {
      if (!it.started) {
        it.started = true;
        it.onStart?.();
      }
      if (!it.ended) {
        it.ended = true;
        it.onUpdate?.(1, 1);
        it.onComplete?.();
      }
    }
    this.time = this.duration;
    this.finished = true;
    this.onDone?.();
  }
}

/** Rise a ground-anchored group up into place. */
export function rise(tl, obj, opts = {}) {
  const {
    delay = 0,
    duration = 0.9,
    from = -1.8,
    pop = 0,
    popFrom = 0.55,
    ease = Ease.outCubic,
    popEase = Ease.outBack,
  } = opts;
  const baseY = obj.position.y;
  const baseScale = obj.scale.clone();
  obj.visible = false;
  const calc = (t) => {
    obj.position.y = baseY + from * (1 - t);
    if (pop > 0) {
      const pt = popEase(Math.min(1, Math.max(0, (t - (1 - pop)) / pop)));
      const s = popFrom + (1 - popFrom) * pt;
      obj.scale.set(baseScale.x * s, baseScale.y * s, baseScale.z * s);
    }
  };
  tl.add({
    delay,
    duration,
    ease,
    onStart() {
      obj.visible = true;
    },
    onUpdate(t) {
      calc(t);
    },
    onComplete() {
      obj.visible = true;
      obj.position.y = baseY;
      obj.scale.copy(baseScale);
    },
  });
  return obj;
}

/** Scale-pop a mesh/group in place (small props). */
export function pop(tl, obj, opts = {}) {
  const { delay = 0, duration = 0.6, from = 0.01, ease = Ease.outBack } = opts;
  const base = obj.scale.clone();
  obj.visible = false;
  tl.add({
    delay,
    duration,
    ease,
    onStart() {
      obj.visible = true;
    },
    onUpdate(t) {
      const s = from + (1 - from) * t;
      obj.scale.set(base.x * s, base.y * s, base.z * s);
    },
    onComplete() {
      obj.visible = true;
      obj.scale.copy(base);
    },
  });
  return obj;
}

export function tween(tl, opts) {
  return tl.add(opts);
}

/** Fade material opacity over time. */
export function fadeMaterial(tl, material, opts = {}) {
  const { delay = 0, duration = 1, from = 0, to = 1, ease = Ease.outCubic } = opts;
  const base = material.userData._baseOpacity ?? material.opacity;
  material.userData._baseOpacity = base;
  material.transparent = true;
  material.opacity = from;
  tl.add({
    delay,
    duration,
    ease,
    onUpdate(t) {
      material.opacity = from + (to - from) * t;
    },
    onComplete() {
      material.opacity = to;
    },
  });
}

/** Smooth flicker driver for neon / fluorescent. */
export function makeFlicker(seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  let nextBurst = 2 + rnd() * 6;
  let burst = 0;
  let burstLevel = 1;
  return (time, base = 1) => {
    if (time > nextBurst) {
      burst = 0.18 + rnd() * 0.3;
      burstLevel = 0.35 + rnd() * 0.4;
      nextBurst = time + 2.5 + rnd() * 8;
    }
    if (burst > 0) {
      burst -= 0.016;
      const k = Math.sin(time * 90 + seed) > 0 ? 1 : 0.3;
      return base * (burstLevel + (1 - burstLevel) * k * 0.8);
    }
    return base;
  };
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  return t * t * (3 - 2 * t);
}
