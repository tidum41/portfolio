/**
 * Proto (?toc=b): the TOC square travels like the cursor trail
 * (GlobalCustomCursor, XMB style). The lead square eases to the active row;
 * along the way it leaves flat stamps at uneven gaps that pop, drift a little,
 * freeze with a slight sideways scatter, then hold and dissolve. Same
 * behaviour as the cursor, on slower timings. Vertical travel only.
 */

const STIFFNESS = 7.5; // critically damped spring (1/s): ~0.6s to arrive
const LIFETIME_MS = 900; // cursor: 360
const DRIFT_MS = 160; // cursor: 40
const MIN_GAP = 10; // px of travel between stamps
const MAX_CHAIN = 7; // long jumps spread the gap, so the chain never smears
const OPACITY = 0.42;
const SCALE = 0.9;
const POP = 0.14;
const SCATTER = 0.9;
const HOLD = 0.32; // fraction of life at full presence, as on the cursor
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
    active: false, frozen: false, born: 0, x: 0, y: 0, vy: 0, dir: 1,
    size: 1, alpha: 1, life: LIFETIME_MS, pop: 1,
  }));
  let y: number | null = null;
  let v = 0;
  let target = 0;
  let gap = MIN_GAP;
  let travel = 0;
  let count = 0;
  let raf = 0;
  let last = 0;

  const writeHead = () => { head.style.transform = `translate3d(0,${y}px,0)`; };

  const clearStamps = () => {
    stamps.forEach((s, i) => { s.active = false; nodes[i].style.opacity = "0"; });
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const spawn = (now: number, dir: number, speed: number) => {
    if (!stamps.length) return;
    const gen = count++;
    const s = stamps[gen % stamps.length];
    s.active = true;
    s.frozen = false;
    s.born = now;
    s.x = 0;
    s.y = (y as number) - dir * 3;
    s.dir = dir;
    s.vy = dir * Math.min(speed, 7) * 0.12;
    s.size = 1 - 0.32 * unit(gen * 37, 10);
    s.alpha = 1 - 0.38 * unit(gen * 41, 11);
    s.life = LIFETIME_MS * (0.82 + 0.36 * unit(gen * 29, 10));
    s.pop = 1 + POP * (0.7 + 0.6 * unit(gen * 19, 8));
  };

  const tick = (now: number) => {
    const dt = Math.min(Math.max(now - last, 0), 34);
    last = now;
    const frames = dt / FRAME_MS;

    // Exact critically damped step: soft start, soft landing, and a new target
    // mid-flight keeps the current velocity instead of restarting.
    const from = y as number;
    const offset = from - target;
    const sec = dt / 1000;
    const k = (v + STIFFNESS * offset) * sec;
    const decay = Math.exp(-STIFFNESS * sec);
    v = (v - STIFFNESS * k) * decay;
    y = target + (offset + k) * decay;
    const arrived = Math.abs(y - target) < 0.1 && Math.abs(v) < 2;
    if (arrived) { y = target; v = 0; }
    writeHead();

    const moved = y - from;
    travel += Math.abs(moved);
    // Spacing jitters per stamp so the chain isn't a metronome.
    const nextGap = gap * (0.68 + 0.64 * (((count * 53) % 11) / 10));
    if (!arrived && travel >= nextGap) {
      travel = 0;
      spawn(now, Math.sign(moved), Math.abs(moved) / Math.max(frames, 0.001));
    }

    let alive = false;
    stamps.forEach((s, i) => {
      if (!s.active) return;
      const age = now - s.born;
      if (age >= s.life) {
        s.active = false;
        nodes[i].style.opacity = "0";
        return;
      }
      alive = true;
      if (!s.frozen) {
        if (age < DRIFT_MS) {
          s.y += s.vy * frames;
          s.vy *= Math.pow(0.86, frames);
          s.pop += (1 - s.pop) * (1 - Math.pow(0.9, frames));
        } else {
          s.frozen = true;
          s.pop = 1;
          const sign = (i + count) % 2 === 0 ? 1 : -1;
          s.x += sign * SCATTER * (0.35 + 1.45 * unit(i * 17 + count, 10));
        }
      }
      const age01 = age / s.life;
      const dissolve = age01 <= HOLD ? 1 : 1 - Math.pow((age01 - HOLD) / (1 - HOLD), 1.55);
      const scale = SCALE * s.size * s.pop * (1 - 0.28 * age01);
      nodes[i].style.transform = `translate3d(${s.x}px,${s.y}px,0) scale(${scale})`;
      nodes[i].style.opacity = String(OPACITY * s.alpha * dissolve);
    });

    raf = !arrived || alive ? requestAnimationFrame(tick) : 0;
  };

  return {
    moveTo(next: number, animate: boolean) {
      if (!animate || y === null) {
        stop();
        clearStamps();
        y = target = next;
        v = 0;
        travel = 0;
        writeHead();
        return;
      }
      if (next === target) return;
      target = next;
      gap = Math.max(MIN_GAP, Math.abs(target - y) / MAX_CHAIN);
      if (!raf) {
        last = performance.now();
        travel = 0;
        raf = requestAnimationFrame(tick);
      }
    },
    destroy() {
      stop();
      clearStamps();
    },
  };
}
