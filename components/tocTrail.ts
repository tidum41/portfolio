/**
 * TOC square travel, modelled on the site cursor trail
 * (GlobalCustomCursor XMB). The lead square eases toward the target row
 * (hovered item under a fine pointer, otherwise the scroll-active item);
 * along the way it leaves small ink stamps at ~42px gaps that briefly drift,
 * freeze, hold, then dissolve. Colorless.
 *
 * Cursor defaults this copies: lifetime 360, spawnGap 42, opacity 0.18,
 * drift 40ms, vy *= 0.86, scatter 1.15, pop 0.65, hold 0.32, pow 1.55,
 * lerpMin 0.08. Scale stays 1 so the stamps match the lead square.
 */

const LERP = 0.08;
const LIFETIME_MS = 360;
const DRIFT_MS = 40;
const SPAWN_GAP = 42;
const OPACITY = 0.18;
const SCALE = 1;
const POP = 0.65;
const SCATTER = 1.15;
const HOLD = 0.32;
const SETTLE = 0.4;
const FRAME_MS = 1000 / 60;

type Stamp = {
  active: boolean;
  frozen: boolean;
  born: number;
  x: number;
  y: number;
  vy: number;
  dir: number;
  size: number;
  alpha: number;
  life: number;
  pop: number;
};

const unit = (n: number, mod: number) => (n % mod) / (mod - 1);

export function createTocTrail(head: HTMLElement, nodes: HTMLElement[]) {
  const stamps: Stamp[] = nodes.map(() => ({
    active: false,
    frozen: false,
    born: 0,
    x: 0,
    y: 0,
    vy: 0,
    dir: 1,
    size: 1,
    alpha: 1,
    life: LIFETIME_MS,
    pop: 1,
  }));
  let x = 0;
  let y: number | null = null;
  let targetX = 0;
  let targetY = 0;
  let travel = 0;
  let count = 0;
  let raf = 0;
  let last = 0;

  const writeHead = () => {
    head.style.transform = `translate3d(${x}px,${y}px,0)`;
  };

  const clearStamps = () => {
    for (let i = 0; i < stamps.length; i++) {
      stamps[i].active = false;
      nodes[i].style.opacity = "0";
      nodes[i].style.willChange = "";
    }
  };

  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    head.style.willChange = "";
  };

  const spawn = (now: number, dir: number, speed: number) => {
    if (!stamps.length) return;
    const gen = count++;
    const idx = gen % stamps.length;
    const s = stamps[idx];
    s.active = true;
    s.frozen = false;
    s.born = now;
    s.x = x;
    s.y = (y as number) - dir * 5;
    s.dir = dir;
    s.vy = dir * Math.min(speed, 7) * 0.2;
    s.size = 1 - 0.32 * unit(gen * 37, 10);
    s.alpha = 1 - 0.38 * unit(gen * 41, 11);
    s.life = LIFETIME_MS * (0.82 + 0.36 * unit(gen * 29, 10));
    s.pop = 1 + 0.22 * POP * (0.7 + 0.6 * unit(gen * 19, 8));
    nodes[idx].style.willChange = "transform";
  };

  const tick = (now: number) => {
    const dt = Math.min(Math.max(now - last, 0), 34);
    last = now;
    const frames = dt / FRAME_MS;
    const alpha = 1 - Math.pow(1 - LERP, frames);

    const fromY = y as number;
    x += (targetX - x) * alpha;
    y = fromY + (targetY - fromY) * alpha;
    const arrived =
      Math.abs(y - targetY) < SETTLE &&
      Math.abs(x - targetX) < SETTLE;
    if (arrived) {
      x = targetX;
      y = targetY;
    }
    writeHead();

    const moved = (y as number) - fromY;
    travel += Math.abs(moved);
    const gapMul = 0.68 + 0.64 * (((count * 53) % 11) / 10);
    if (!arrived && travel >= SPAWN_GAP * gapMul) {
      travel = 0;
      spawn(now, Math.sign(moved) || 1, Math.abs(moved) / Math.max(frames, 0.001));
    }

    let alive = false;
    for (let i = 0; i < stamps.length; i++) {
      const s = stamps[i];
      if (!s.active) continue;
      const age = now - s.born;
      if (age >= s.life) {
        s.active = false;
        nodes[i].style.opacity = "0";
        nodes[i].style.willChange = "";
        continue;
      }
      alive = true;
      if (!s.frozen) {
        if (age < DRIFT_MS) {
          s.y += s.vy * frames;
          s.vy *= Math.pow(0.86, frames);
          s.pop += (1 - s.pop) * (1 - Math.pow(0.82, frames));
        } else {
          s.frozen = true;
          s.pop = 1;
          const sign = ((i * 13 + count) % 2) === 0 ? 1 : -1;
          const scatterMul = 0.35 + 1.45 * (((i * 17 + count) % 10) / 9);
          s.x += sign * SCATTER * scatterMul * (0.8 + 0.5 * s.size);
        }
      }
      const age01 = age / s.life;
      const dissolve =
        age01 <= HOLD
          ? 1
          : 1 - Math.pow((age01 - HOLD) / (1 - HOLD), 1.55);
      const scale = Math.max(0.08, SCALE * s.size * s.pop * (1 - 0.28 * age01));
      nodes[i].style.transform = `translate3d(${s.x}px,${s.y}px,0) scale(${scale})`;
      nodes[i].style.opacity = String(OPACITY * s.alpha * dissolve);
    }

    if (!arrived || alive) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
      head.style.willChange = "";
    }
  };

  return {
    moveTo(nextX: number, nextY: number, animate: boolean) {
      if (!animate || y === null) {
        stop();
        clearStamps();
        x = targetX = nextX;
        y = targetY = nextY;
        travel = 0;
        writeHead();
        return;
      }
      if (nextX === targetX && nextY === targetY) return;
      targetX = nextX;
      targetY = nextY;
      if (!raf) {
        last = performance.now();
        travel = 0;
        head.style.willChange = "transform";
        raf = requestAnimationFrame(tick);
      }
    },
    destroy() {
      stop();
      clearStamps();
    },
  };
}
